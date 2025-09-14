import { createTool } from '@mastra/core';
import { z } from 'zod';
import prisma from '@idea/db';
import { format } from 'date-fns';

export const generateReportTool = createTool({
  id: 'generate-report',
  name: 'Generate Patent Report',
  description: 'Generate a markdown report for selected patents',
  inputSchema: z.object({
    applicationIds: z.array(z.string()).describe('Array of application IDs to include in report'),
    includeDetails: z.boolean().default(true).describe('Include detailed information'),
    includeCitations: z.boolean().default(true).describe('Include citation information'),
    includeTimeline: z.boolean().default(true).describe('Include legal event timeline')
  }),
  execute: async ({ input }) => {
    try {
      const applications = await prisma.patentApplication.findMany({
        where: {
          id: {
            in: input.applicationIds
          }
        },
        include: {
          publications: true,
          parties: {
            include: {
              party: true
            }
          },
          ipcs: {
            include: {
              ipc: true
            }
          },
          fis: {
            include: {
              fi: true
            }
          },
          fterms: {
            include: {
              fterm: true
            }
          },
          citations: input.includeCitations,
          legalEvents: {
            orderBy: {
              eventDate: 'asc'
            },
            take: input.includeTimeline ? 100 : 0
          }
        }
      });
      
      if (applications.length === 0) {
        return {
          success: false,
          error: 'No applications found with provided IDs'
        };
      }
      
      // Generate markdown report
      let report = '# 特許調査レポート\n\n';
      report += `生成日: ${format(new Date(), 'yyyy年MM月dd日')}\n\n`;
      report += `対象件数: ${applications.length}件\n\n`;
      report += '---\n\n';
      
      for (const app of applications) {
        report += `## ${app.appNumber}\n\n`;
        
        // Basic information
        report += '### 基本情報\n\n';
        report += `| 項目 | 内容 |\n`;
        report += `|------|------|\n`;
        report += `| 出願番号 | ${app.appNumber} |\n`;
        report += `| 出願日 | ${app.filingDate ? format(app.filingDate, 'yyyy/MM/dd') : '—'} |\n`;
        report += `| 発明の名称 | ${app.titleJa || '—'} |\n`;
        if (app.titleEn) {
          report += `| Title (EN) | ${app.titleEn} |\n`;
        }
        report += `| 状態 | ${app.status || '—'} |\n`;
        report += '\n';
        
        // Applicants
        if (app.parties.length > 0) {
          report += '### 出願人\n\n';
          const applicants = app.parties.filter(p => p.role === 'applicant');
          for (const party of applicants) {
            report += `- ${party.party.name}\n`;
          }
          report += '\n';
        }
        
        // Classifications
        if (app.ipcs.length > 0 || app.fis.length > 0 || app.fterms.length > 0) {
          report += '### 分類\n\n';
          
          if (app.ipcs.length > 0) {
            report += '**IPC分類:**\n';
            for (const ipc of app.ipcs) {
              report += `- ${ipc.ipc.code}${ipc.isMain ? ' (主)' : ''}\n`;
            }
            report += '\n';
          }
          
          if (app.fis.length > 0) {
            report += '**FI分類:**\n';
            for (const fi of app.fis) {
              report += `- ${fi.fi.themeCode} ${fi.fi.fiCode}\n`;
            }
            report += '\n';
          }
          
          if (app.fterms.length > 0) {
            report += '**Fターム:**\n';
            for (const fterm of app.fterms.slice(0, 10)) {
              report += `- ${fterm.fterm.themeCode}${fterm.fterm.facet}${fterm.fterm.term}\n`;
            }
            if (app.fterms.length > 10) {
              report += `- ...他${app.fterms.length - 10}件\n`;
            }
            report += '\n';
          }
        }
        
        // Abstract
        if (app.abstractJa && input.includeDetails) {
          report += '### 要約\n\n';
          report += app.abstractJa + '\n\n';
        }
        
        // Citations
        if (input.includeCitations && app.citations.length > 0) {
          report += '### 引用文献\n\n';
          const patentCitations = app.citations.filter(c => c.citedType === 'patent');
          const nplCitations = app.citations.filter(c => c.citedType === 'npl');
          
          if (patentCitations.length > 0) {
            report += '**特許文献:**\n';
            for (const citation of patentCitations) {
              report += `- ${citation.citedDocno || citation.citedPubno || '—'}`;
              if (citation.category) {
                report += ` [${citation.category}]`;
              }
              report += '\n';
            }
            report += '\n';
          }
          
          if (nplCitations.length > 0) {
            report += '**非特許文献:**\n';
            for (const citation of nplCitations) {
              report += `- ${citation.nplText || '—'}\n`;
            }
            report += '\n';
          }
        }
        
        // Timeline
        if (input.includeTimeline && app.legalEvents.length > 0) {
          report += '### 経過情報\n\n';
          report += '| 日付 | イベント | 詳細 |\n';
          report += '|------|----------|------|\n';
          for (const event of app.legalEvents.slice(0, 20)) {
            const date = event.eventDate ? format(event.eventDate, 'yyyy/MM/dd') : '—';
            const code = event.eventCode || '—';
            const detail = event.detailJson ? JSON.stringify(event.detailJson).substring(0, 50) : '—';
            report += `| ${date} | ${code} | ${detail} |\n`;
          }
          if (app.legalEvents.length > 20) {
            report += `| ... | 他${app.legalEvents.length - 20}件 | ... |\n`;
          }
          report += '\n';
        }
        
        report += '---\n\n';
      }
      
      return {
        success: true,
        report,
        applicationCount: applications.length
      };
    } catch (error) {
      console.error('Report generation failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
});