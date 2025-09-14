import { createTool } from '@mastra/core';
import { z } from 'zod';
import prisma from '@idea/db';

export const searchPatentsTool = createTool({
  id: 'search-patents',
  name: 'Search Patents',
  description: 'Search patents using various criteria including full-text search',
  inputSchema: z.object({
    keyword: z.string().optional().describe('Keyword for full-text search'),
    applicant: z.string().optional().describe('Applicant name'),
    ipc: z.string().optional().describe('IPC classification code'),
    fi: z.string().optional().describe('FI classification'),
    fterm: z.string().optional().describe('F-term'),
    yearFrom: z.number().optional().describe('Filing year from'),
    yearTo: z.number().optional().describe('Filing year to'),
    status: z.string().optional().describe('Application status'),
    limit: z.number().default(50).describe('Maximum results to return')
  }),
  execute: async ({ input }) => {
    try {
      const where: any = {};
      
      // Build search conditions
      if (input.applicant) {
        where.parties = {
          some: {
            role: 'applicant',
            party: {
              name: {
                contains: input.applicant,
                mode: 'insensitive'
              }
            }
          }
        };
      }
      
      if (input.ipc) {
        where.ipcs = {
          some: {
            ipc: {
              code: {
                startsWith: input.ipc.toUpperCase()
              }
            }
          }
        };
      }
      
      if (input.fi) {
        where.fis = {
          some: {
            fi: {
              OR: [
                { themeCode: input.fi },
                { fiCode: { contains: input.fi } }
              ]
            }
          }
        };
      }
      
      if (input.fterm) {
        where.fterms = {
          some: {
            fterm: {
              OR: [
                { themeCode: input.fterm },
                { term: { contains: input.fterm } }
              ]
            }
          }
        };
      }
      
      if (input.yearFrom || input.yearTo) {
        where.filingDate = {};
        if (input.yearFrom) {
          where.filingDate.gte = new Date(`${input.yearFrom}-01-01`);
        }
        if (input.yearTo) {
          where.filingDate.lte = new Date(`${input.yearTo}-12-31`);
        }
      }
      
      if (input.status) {
        where.status = input.status;
      }
      
      // For full-text search with PGroonga (if keyword provided)
      let results;
      if (input.keyword) {
        // Use raw query for PGroonga full-text search
        const searchQuery = `
          SELECT DISTINCT pa.*
          FROM "PatentApplication" pa
          WHERE 
            ("titleJa" &@~ $1 OR "titleEn" &@~ $1 OR "abstractJa" &@~ $1)
            ${Object.keys(where).length > 0 ? 'AND' : ''}
            ${Object.keys(where).map((key, idx) => {
              if (key === 'filingDate' && where.filingDate) {
                const conditions = [];
                if (where.filingDate.gte) conditions.push(`"filingDate" >= $${idx + 2}`);
                if (where.filingDate.lte) conditions.push(`"filingDate" <= $${idx + 3}`);
                return conditions.join(' AND ');
              }
              return '';
            }).filter(Boolean).join(' AND ')}
          ORDER BY "filingDate" DESC
          LIMIT $${Object.keys(where).length + 2}
        `;
        
        const params = [input.keyword];
        if (where.filingDate?.gte) params.push(where.filingDate.gte);
        if (where.filingDate?.lte) params.push(where.filingDate.lte);
        params.push(input.limit);
        
        // For MVP, use simple contains search instead of raw PGroonga query
        where.OR = [
          { titleJa: { contains: input.keyword, mode: 'insensitive' } },
          { titleEn: { contains: input.keyword, mode: 'insensitive' } },
          { abstractJa: { contains: input.keyword, mode: 'insensitive' } }
        ];
      }
      
      // Execute search
      results = await prisma.patentApplication.findMany({
        where,
        take: input.limit,
        include: {
          publications: {
            select: {
              pubNumber: true,
              pubDate: true
            },
            take: 1
          },
          parties: {
            where: { role: 'applicant' },
            include: {
              party: {
                select: {
                  name: true
                }
              }
            },
            take: 3
          },
          ipcs: {
            where: { isMain: true },
            include: {
              ipc: {
                select: {
                  code: true
                }
              }
            },
            take: 1
          }
        },
        orderBy: {
          filingDate: 'desc'
        }
      });
      
      // Format results
      const formattedResults = results.map(app => ({
        id: app.id,
        appNumber: app.appNumber,
        filingDate: app.filingDate,
        titleJa: app.titleJa,
        titleEn: app.titleEn,
        status: app.status,
        applicants: app.parties.map(p => p.party.name),
        mainIpc: app.ipcs[0]?.ipc.code || null,
        publications: app.publications
      }));
      
      return {
        success: true,
        count: formattedResults.length,
        results: formattedResults
      };
    } catch (error) {
      console.error('Search failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
});