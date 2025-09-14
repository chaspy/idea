#!/usr/bin/env tsx
import path from 'node:path';
import prisma from '@idea/db';
import { TSVParser } from '@idea/parsers';

async function importSampleData() {
  console.log('🚀 Starting sample data import...\n');
  
  const parser = new TSVParser(prisma);
  const dataDir = path.join(process.cwd(), 'data', 'sample');
  
  const imports = [
    { file: 'applications.tsv', type: 'application' as const },
    { file: 'parties.tsv', type: 'party' as const },
    { file: 'ipcs.tsv', type: 'ipc' as const }
  ];
  
  const results = {
    total: 0,
    failed: 0,
    errors: [] as string[]
  };
  
  for (const { file, type } of imports) {
    const filePath = path.join(dataDir, file);
    console.log(`📁 Importing ${type} data from ${file}...`);
    
    try {
      const result = await parser.importTSV(filePath, type);
      console.log(`✅ ${type}: ${result.imported} imported, ${result.failed} failed`);
      
      results.total += result.imported;
      results.failed += result.failed;
      
      if (result.errors.length > 0) {
        console.log(`⚠️  Errors in ${type}:`);
        result.errors.slice(0, 3).forEach(err => {
          console.log(`   - Row ${err.row}: ${err.error}`);
          results.errors.push(`${type} row ${err.row}: ${err.error}`);
        });
      }
    } catch (error) {
      console.error(`❌ Failed to import ${type}:`, error);
      results.errors.push(`${type}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
    
    console.log('');
  }
  
  console.log('📊 Import Summary:');
  console.log(`   Total imported: ${results.total}`);
  console.log(`   Total failed: ${results.failed}`);
  
  if (results.errors.length > 0) {
    console.log('\n⚠️  Errors encountered:');
    results.errors.forEach(err => console.log(`   - ${err}`));
  }
  
  console.log('\n✨ Sample data import completed!');
}

// Run the import
importSampleData()
  .catch(error => {
    console.error('Fatal error during import:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });