import { createTool } from '@mastra/core';
import { z } from 'zod';
import prisma from '@idea/db';
import { TSVParser } from '@idea/parsers';

export const importTsvTool = createTool({
  id: 'tsv-import',
  name: 'Import TSV Data',
  description: 'Import JPO standard TSV data into PostgreSQL database',
  inputSchema: z.object({
    path: z.string().describe('Path to the TSV file'),
    dataType: z.enum([
      'application',
      'publication', 
      'party',
      'ipc',
      'fi',
      'fterm',
      'citation',
      'legal_event',
      'trial'
    ]).describe('Type of data being imported')
  }),
  execute: async ({ input }) => {
    const parser = new TSVParser(prisma);
    
    try {
      console.log(`Starting import of ${input.dataType} data from ${input.path}`);
      const result = await parser.importTSV(input.path, input.dataType);
      
      console.log(`Import completed: ${result.imported} imported, ${result.failed} failed`);
      
      if (result.errors.length > 0) {
        console.error('Errors during import:', result.errors.slice(0, 10));
      }
      
      return {
        success: true,
        imported: result.imported,
        failed: result.failed,
        errors: result.errors.slice(0, 10)
      };
    } catch (error) {
      console.error('Import failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
});