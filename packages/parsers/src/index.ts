import { parse } from 'csv-parse';
import fs from 'node:fs';
import path from 'node:path';
import yaml from 'yaml';
import type { PrismaClient } from '@prisma/client';

export interface MappingConfig {
  application: Record<string, string>;
  publication: Record<string, string>;
  party: Record<string, string>;
  ipc: Record<string, string>;
  fi: Record<string, string>;
  fterm: Record<string, string>;
  citation: Record<string, string>;
  legal_event: Record<string, string>;
  trial: Record<string, string>;
  code_tables: Record<string, Record<string, string>>;
}

export interface ImportResult {
  imported: number;
  failed: number;
  errors: Array<{ row: number; error: string }>;
}

export class TSVParser {
  private mapping: MappingConfig;
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient, mappingPath?: string) {
    this.prisma = prisma;
    const configPath = mappingPath || path.join(process.cwd(), 'docs', 'mapping.yml');
    const mappingContent = fs.readFileSync(configPath, 'utf-8');
    this.mapping = yaml.parse(mappingContent);
  }

  async importTSV(filePath: string, dataType: keyof MappingConfig): Promise<ImportResult> {
    const result: ImportResult = {
      imported: 0,
      failed: 0,
      errors: []
    };

    if (!this.mapping[dataType]) {
      throw new Error(`Unknown data type: ${dataType}`);
    }

    const stream = fs.createReadStream(filePath);
    const parser = parse({
      delimiter: '\t',
      columns: true,
      bom: true,
      skip_empty_lines: true,
      relax_quotes: true
    });

    return new Promise((resolve, reject) => {
      const batchSize = Number(process.env.IMPORT_BATCH_SIZE) || 1000;
      const batch: any[] = [];

      stream
        .pipe(parser)
        .on('data', async (row) => {
          batch.push(row);
          
          if (batch.length >= batchSize) {
            parser.pause();
            await this.processBatch(batch.splice(0), dataType, result);
            parser.resume();
          }
        })
        .on('end', async () => {
          if (batch.length > 0) {
            await this.processBatch(batch, dataType, result);
          }
          resolve(result);
        })
        .on('error', (error) => {
          reject(error);
        });
    });
  }

  private async processBatch(
    rows: any[],
    dataType: keyof MappingConfig,
    result: ImportResult
  ): Promise<void> {
    for (const row of rows) {
      try {
        await this.processRow(row, dataType);
        result.imported++;
      } catch (error) {
        result.failed++;
        result.errors.push({
          row: result.imported + result.failed,
          error: error instanceof Error ? error.message : String(error)
        });
      }
    }
  }

  private async processRow(row: any, dataType: keyof MappingConfig): Promise<void> {
    const map = this.mapping[dataType] as Record<string, string>;

    switch (dataType) {
      case 'application':
        await this.processApplication(row, map);
        break;
      case 'publication':
        await this.processPublication(row, map);
        break;
      case 'party':
        await this.processParty(row, map);
        break;
      case 'ipc':
        await this.processIPC(row, map);
        break;
      case 'fi':
        await this.processFI(row, map);
        break;
      case 'fterm':
        await this.processFTerm(row, map);
        break;
      case 'citation':
        await this.processCitation(row, map);
        break;
      case 'legal_event':
        await this.processLegalEvent(row, map);
        break;
      case 'trial':
        await this.processTrial(row, map);
        break;
      default:
        throw new Error(`Unsupported data type: ${dataType}`);
    }
  }

  private async processApplication(row: any, map: Record<string, string>) {
    const appNumber = row[map.appNumber];
    if (!appNumber) return;

    await this.prisma.patentApplication.upsert({
      where: { appNumber },
      create: {
        appNumber,
        filingDate: this.parseDate(row[map.filingDate]),
        titleJa: row[map.titleJa] || null,
        titleEn: row[map.titleEn] || null,
        kind: row[map.kind] || null,
        status: row[map.status] || null,
        abstractJa: row[map.abstractJa] || null,
        abstractEn: row[map.abstractEn] || null
        // embedding field disabled until pgvector is available
      },
      update: {
        filingDate: this.parseDate(row[map.filingDate]),
        titleJa: row[map.titleJa] || null,
        titleEn: row[map.titleEn] || null,
        kind: row[map.kind] || null,
        status: row[map.status] || null,
        abstractJa: row[map.abstractJa] || null,
        abstractEn: row[map.abstractEn] || null
      }
    });
  }

  private async processPublication(row: any, map: Record<string, string>) {
    const pubNumber = row[map.pubNumber];
    const appNumber = row[map.appNumber];
    if (!pubNumber || !appNumber) return;

    const app = await this.prisma.patentApplication.findUnique({
      where: { appNumber }
    });
    if (!app) return;

    await this.prisma.publication.upsert({
      where: { pubNumber },
      create: {
        pubNumber,
        appId: app.id,
        pubDate: this.parseDate(row[map.pubDate]),
        kind: row[map.kind] || null,
        docType: row[map.docType] || null
      },
      update: {
        pubDate: this.parseDate(row[map.pubDate]),
        kind: row[map.kind] || null,
        docType: row[map.docType] || null
      }
    });
  }

  private async processParty(row: any, map: Record<string, string>) {
    const name = row[map.name];
    const appNumber = row[map.appNumber];
    if (!name || !appNumber) return;

    const app = await this.prisma.patentApplication.findUnique({
      where: { appNumber }
    });
    if (!app) return;

    // First, create or get the party
    const party = await this.prisma.party.upsert({
      where: { 
        jpoPartyCode: row[map.jpoPartyCode] || `generated_${name}` 
      },
      create: {
        name,
        nameEn: row[map.nameEn] || null,
        type: row[map.type] || 'unknown',
        jpoPartyCode: row[map.jpoPartyCode] || null
      },
      update: {
        name,
        nameEn: row[map.nameEn] || null,
        type: row[map.type] || 'unknown'
      }
    });

    // Then create the relationship
    const role = row[map.role] || 'applicant';
    await this.prisma.applicationParty.upsert({
      where: {
        appId_partyId_role: {
          appId: app.id,
          partyId: party.id,
          role
        }
      },
      create: {
        appId: app.id,
        partyId: party.id,
        role
      },
      update: {}
    });
  }

  private async processIPC(row: any, map: Record<string, string>) {
    const code = row[map.code];
    const appNumber = row[map.appNumber];
    if (!code || !appNumber) return;

    const app = await this.prisma.patentApplication.findUnique({
      where: { appNumber }
    });
    if (!app) return;

    const ipc = await this.prisma.iPC.upsert({
      where: { code },
      create: { code },
      update: {}
    });

    await this.prisma.applicationIPC.upsert({
      where: {
        appId_ipcId: {
          appId: app.id,
          ipcId: ipc.id
        }
      },
      create: {
        appId: app.id,
        ipcId: ipc.id,
        isMain: row[map.isMain] === '1' || row[map.isMain] === 'true'
      },
      update: {
        isMain: row[map.isMain] === '1' || row[map.isMain] === 'true'
      }
    });
  }

  private async processFI(row: any, map: Record<string, string>) {
    const themeCode = row[map.themeCode];
    const fiCode = row[map.fiCode];
    const appNumber = row[map.appNumber];
    if (!themeCode || !fiCode || !appNumber) return;

    const app = await this.prisma.patentApplication.findUnique({
      where: { appNumber }
    });
    if (!app) return;

    const fi = await this.prisma.fI.upsert({
      where: {
        themeCode_fiCode: { themeCode, fiCode }
      },
      create: { themeCode, fiCode },
      update: {}
    });

    await this.prisma.applicationFI.upsert({
      where: {
        appId_fiId: {
          appId: app.id,
          fiId: fi.id
        }
      },
      create: {
        appId: app.id,
        fiId: fi.id
      },
      update: {}
    });
  }

  private async processFTerm(row: any, map: Record<string, string>) {
    const themeCode = row[map.themeCode];
    const facet = row[map.facet];
    const term = row[map.term];
    const appNumber = row[map.appNumber];
    if (!themeCode || !facet || !term || !appNumber) return;

    const app = await this.prisma.patentApplication.findUnique({
      where: { appNumber }
    });
    if (!app) return;

    const fterm = await this.prisma.fTerm.upsert({
      where: {
        themeCode_facet_term: { themeCode, facet, term }
      },
      create: { themeCode, facet, term },
      update: {}
    });

    await this.prisma.applicationFTerm.upsert({
      where: {
        appId_ftermId: {
          appId: app.id,
          ftermId: fterm.id
        }
      },
      create: {
        appId: app.id,
        ftermId: fterm.id
      },
      update: {}
    });
  }

  private async processCitation(row: any, map: Record<string, string>) {
    const appNumber = row[map.appNumber];
    if (!appNumber) return;

    const app = await this.prisma.patentApplication.findUnique({
      where: { appNumber }
    });
    if (!app) return;

    await this.prisma.citation.create({
      data: {
        appId: app.id,
        citedType: row[map.citedType] || 'unknown',
        citedDocno: row[map.citedDocno] || null,
        citedPubno: row[map.citedPubno] || null,
        nplText: row[map.nplText] || null,
        category: row[map.category] || null
      }
    });
  }

  private async processLegalEvent(row: any, map: Record<string, string>) {
    const appNumber = row[map.appNumber];
    if (!appNumber) return;

    const app = await this.prisma.patentApplication.findUnique({
      where: { appNumber }
    });
    if (!app) return;

    await this.prisma.legalEvent.create({
      data: {
        appId: app.id,
        eventDate: this.parseDate(row[map.eventDate]),
        eventCode: row[map.eventCode] || null,
        docCode: row[map.docCode] || null,
        detailJson: row[map.detail] ? { detail: row[map.detail] } : undefined
      }
    });
  }

  private async processTrial(row: any, map: Record<string, string>) {
    const appNumber = row[map.appNumber];
    if (!appNumber) return;

    const app = await this.prisma.patentApplication.findUnique({
      where: { appNumber }
    });
    if (!app) return;

    await this.prisma.trialCase.create({
      data: {
        appId: app.id,
        caseNumber: row[map.caseNumber] || null,
        type: row[map.type] || null,
        stage: row[map.stage] || null,
        decisionDate: this.parseDate(row[map.decisionDate]),
        detailJson: row[map.detail] ? { detail: row[map.detail] } : undefined
      }
    });
  }

  private parseDate(dateStr: string | undefined): Date | null {
    if (!dateStr) return null;
    
    // Handle Japanese date format (YYYY年MM月DD日) or standard format
    const standardDate = dateStr
      .replace(/年/g, '-')
      .replace(/月/g, '-')
      .replace(/日/g, '');
    
    const date = new Date(standardDate);
    return isNaN(date.getTime()) ? null : date;
  }
}

export default TSVParser;