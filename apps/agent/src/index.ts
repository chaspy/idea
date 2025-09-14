import { Mastra } from '@mastra/core';
import dotenv from 'dotenv';
import { importTsvTool } from './tools/importTsv';
import { buildIndexTool } from './tools/buildIndex';
import { searchPatentsTool } from './tools/searchPatents';
import { generateReportTool } from './tools/generateReport';

dotenv.config();

// Initialize Mastra
const mastra = new Mastra({
  tools: [
    importTsvTool,
    buildIndexTool,
    searchPatentsTool,
    generateReportTool
  ]
});

// Example workflows
async function runETLWorkflow(tsvPath: string, dataType: any) {
  console.log('Starting ETL workflow...');
  
  // Import TSV data
  const importResult = await importTsvTool.execute({
    input: { path: tsvPath, dataType }
  });
  
  if (!importResult.success) {
    console.error('Import failed:', importResult.error);
    return;
  }
  
  console.log(`Imported ${importResult.imported} records`);
  
  // Build indexes
  const indexResult = await buildIndexTool.execute({
    input: { indexType: 'all' }
  });
  
  if (!indexResult.success) {
    console.error('Index building failed:', indexResult.error);
    return;
  }
  
  console.log('Indexes built successfully');
}

async function runSearchWorkflow(keyword: string) {
  console.log(`Searching for: ${keyword}`);
  
  const searchResult = await searchPatentsTool.execute({
    input: { keyword, limit: 10 }
  });
  
  if (!searchResult.success) {
    console.error('Search failed:', searchResult.error);
    return;
  }
  
  console.log(`Found ${searchResult.count} results`);
  
  if (searchResult.results && searchResult.results.length > 0) {
    // Generate report for top results
    const appIds = searchResult.results.slice(0, 5).map((r: any) => r.id);
    const reportResult = await generateReportTool.execute({
      input: { applicationIds: appIds, includeDetails: true, includeCitations: true, includeTimeline: true }
    });
    
    if (reportResult.success) {
      console.log('\nGenerated Report:');
      console.log(reportResult.report);
    }
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  
  switch (command) {
    case 'import':
      const filePath = args[1];
      const dataType = args[2] || 'application';
      if (!filePath) {
        console.error('Usage: npm run agent import <file_path> [data_type]');
        process.exit(1);
      }
      await runETLWorkflow(filePath, dataType);
      break;
      
    case 'search':
      const keyword = args.slice(1).join(' ');
      if (!keyword) {
        console.error('Usage: npm run agent search <keyword>');
        process.exit(1);
      }
      await runSearchWorkflow(keyword);
      break;
      
    case 'index':
      const indexType = args[1] || 'all';
      const result = await buildIndexTool.execute({
        input: { indexType: indexType as any }
      });
      console.log(result.success ? 'Index built successfully' : `Failed: ${result.error}`);
      break;
      
    case 'report':
      const ids = args.slice(1);
      if (ids.length === 0) {
        console.error('Usage: npm run agent report <id1> <id2> ...');
        process.exit(1);
      }
      const reportResult = await generateReportTool.execute({
        input: { 
          applicationIds: ids,
          includeDetails: true,
          includeCitations: true,
          includeTimeline: true
        }
      });
      if (reportResult.success) {
        console.log(reportResult.report);
      } else {
        console.error('Report generation failed:', reportResult.error);
      }
      break;
      
    default:
      console.log('idea Mastra Agent');
      console.log('\nAvailable commands:');
      console.log('  import <file_path> [data_type] - Import TSV data');
      console.log('  search <keyword>                - Search patents');
      console.log('  index [type]                    - Build search indexes');
      console.log('  report <id1> <id2> ...          - Generate report for patents');
      break;
  }
}

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

export { mastra, importTsvTool, buildIndexTool, searchPatentsTool, generateReportTool };