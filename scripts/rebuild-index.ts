#!/usr/bin/env tsx
import prisma from '@idea/db';

async function rebuildIndexes() {
  console.log('🔧 Starting index rebuild...\n');
  
  const indexes = [
    {
      name: 'PGroonga indexes for full-text search',
      queries: [
        `CREATE INDEX IF NOT EXISTS idx_patent_title_ja_pgroonga 
         ON "PatentApplication" USING pgroonga ("titleJa");`,
        
        `CREATE INDEX IF NOT EXISTS idx_patent_title_en_pgroonga 
         ON "PatentApplication" USING pgroonga ("titleEn");`,
        
        `CREATE INDEX IF NOT EXISTS idx_patent_abstract_ja_pgroonga 
         ON "PatentApplication" USING pgroonga ("abstractJa");`,
        
        `CREATE INDEX IF NOT EXISTS idx_party_name_pgroonga 
         ON "Party" USING pgroonga ("name");`,
        
        `CREATE INDEX IF NOT EXISTS idx_citation_npl_pgroonga 
         ON "Citation" USING pgroonga ("nplText");`
      ]
    },
    {
      name: 'B-tree indexes for performance',
      queries: [
        `CREATE INDEX IF NOT EXISTS idx_patent_filing_date 
         ON "PatentApplication" ("filingDate" DESC);`,
        
        `CREATE INDEX IF NOT EXISTS idx_legal_event_date 
         ON "LegalEvent" ("eventDate" DESC);`,
        
        `CREATE INDEX IF NOT EXISTS idx_publication_date 
         ON "Publication" ("pubDate" DESC);`,
        
        `CREATE INDEX IF NOT EXISTS idx_patent_status 
         ON "PatentApplication" ("status");`,
        
        `CREATE INDEX IF NOT EXISTS idx_app_party_role 
         ON "ApplicationParty" ("role");`
      ]
    }
  ];
  
  const results = {
    success: 0,
    failed: 0,
    errors: [] as string[]
  };
  
  for (const indexGroup of indexes) {
    console.log(`📋 Creating ${indexGroup.name}...`);
    
    for (const query of indexGroup.queries) {
      const indexName = query.match(/CREATE INDEX IF NOT EXISTS (\w+)/)?.[1] || 'unknown';
      
      try {
        await prisma.$executeRawUnsafe(query);
        console.log(`   ✅ ${indexName}`);
        results.success++;
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        console.log(`   ❌ ${indexName}: ${errorMsg}`);
        results.failed++;
        results.errors.push(`${indexName}: ${errorMsg}`);
      }
    }
    console.log('');
  }
  
  // Analyze tables for query optimization
  console.log('🔍 Analyzing tables for query optimization...');
  try {
    await prisma.$executeRaw`ANALYZE;`;
    console.log('   ✅ Tables analyzed successfully\n');
  } catch (error) {
    console.error('   ❌ Failed to analyze tables:', error);
  }
  
  // Get index statistics
  console.log('📊 Index Statistics:');
  try {
    const indexStats = await prisma.$queryRaw`
      SELECT 
        schemaname,
        tablename,
        indexname,
        pg_size_pretty(pg_relation_size(indexrelid)) as index_size
      FROM pg_stat_user_indexes
      WHERE schemaname = 'public'
      ORDER BY pg_relation_size(indexrelid) DESC
      LIMIT 10;
    ` as any[];
    
    if (indexStats.length > 0) {
      console.log('   Top indexes by size:');
      indexStats.forEach(stat => {
        console.log(`   - ${stat.indexname} on ${stat.tablename}: ${stat.index_size}`);
      });
    }
  } catch (error) {
    console.log('   Could not retrieve index statistics');
  }
  
  console.log('\n📈 Rebuild Summary:');
  console.log(`   Successful: ${results.success}`);
  console.log(`   Failed: ${results.failed}`);
  
  if (results.errors.length > 0) {
    console.log('\n⚠️  Errors encountered:');
    results.errors.forEach(err => console.log(`   - ${err}`));
  }
  
  console.log('\n✨ Index rebuild completed!');
}

// Run the rebuild
rebuildIndexes()
  .catch(error => {
    console.error('Fatal error during index rebuild:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });