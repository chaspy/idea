import { createTool } from '@mastra/core';
import { z } from 'zod';
import prisma from '@idea/db';

export const buildIndexTool = createTool({
  id: 'build-index',
  name: 'Build Search Index',
  description: 'Build or rebuild PGroonga full-text search index',
  inputSchema: z.object({
    indexType: z.enum(['pgroonga', 'btree', 'all']).describe('Type of index to build'),
    tableName: z.string().optional().describe('Specific table to index (optional)')
  }),
  execute: async ({ input }) => {
    try {
      console.log(`Building ${input.indexType} index...`);
      
      const queries: string[] = [];
      
      if (input.indexType === 'pgroonga' || input.indexType === 'all') {
        // Create PGroonga indexes for full-text search
        queries.push(`
          CREATE INDEX IF NOT EXISTS idx_patent_title_ja_pgroonga 
          ON "PatentApplication" USING pgroonga ("titleJa");
        `);
        
        queries.push(`
          CREATE INDEX IF NOT EXISTS idx_patent_title_en_pgroonga 
          ON "PatentApplication" USING pgroonga ("titleEn");
        `);
        
        queries.push(`
          CREATE INDEX IF NOT EXISTS idx_patent_abstract_ja_pgroonga 
          ON "PatentApplication" USING pgroonga ("abstractJa");
        `);
        
        queries.push(`
          CREATE INDEX IF NOT EXISTS idx_party_name_pgroonga 
          ON "Party" USING pgroonga ("name");
        `);
        
        queries.push(`
          CREATE INDEX IF NOT EXISTS idx_citation_npl_pgroonga 
          ON "Citation" USING pgroonga ("nplText");
        `);
      }
      
      if (input.indexType === 'btree' || input.indexType === 'all') {
        // Additional B-tree indexes for performance
        queries.push(`
          CREATE INDEX IF NOT EXISTS idx_patent_filing_date 
          ON "PatentApplication" ("filingDate" DESC);
        `);
        
        queries.push(`
          CREATE INDEX IF NOT EXISTS idx_legal_event_date 
          ON "LegalEvent" ("eventDate" DESC);
        `);
        
        queries.push(`
          CREATE INDEX IF NOT EXISTS idx_publication_date 
          ON "Publication" ("pubDate" DESC);
        `);
      }
      
      // Execute all queries
      const results = [];
      for (const query of queries) {
        try {
          await prisma.$executeRawUnsafe(query);
          results.push({ query: query.substring(0, 50) + '...', status: 'success' });
        } catch (error) {
          results.push({ 
            query: query.substring(0, 50) + '...', 
            status: 'failed',
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }
      
      // Analyze tables for query optimization
      await prisma.$executeRaw`ANALYZE;`;
      
      return {
        success: true,
        message: `${input.indexType} indexes built successfully`,
        results
      };
    } catch (error) {
      console.error('Index building failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
});