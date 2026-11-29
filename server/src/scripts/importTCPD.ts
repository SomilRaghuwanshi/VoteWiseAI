import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { tcpdImportService, TcpdImportStats } from "../services/tcpdImport.service.js";
import { logger } from "../utils/logger.js";
import { disconnectPrisma } from "../config/prisma.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function displayProgressSummary(stats: TcpdImportStats): void {
  const fmt = (n: number) => n.toLocaleString();

  console.log(`
==================================================
                 IMPORT SUMMARY
==================================================
Dataset File:               ${path.basename(stats.filePath)}
Total Rows Read:            ${fmt(stats.totalRowsRead)}
Valid Records:              ${fmt(stats.validRows)}
--------------------------------------------------
States Imported:            ${fmt(stats.statesImported)}
Parties Imported:           ${fmt(stats.partiesImported)}
Candidates Imported:        ${fmt(stats.candidatesImported)}
Constituencies Imported:    ${fmt(stats.constituenciesImported)}
Elections Imported:         ${fmt(stats.electionsImported)}
Election Results Imported:  ${fmt(stats.electionResultsImported)}
Duplicates Prevented:       ${fmt(stats.duplicateResults)}
Skipped:                    ${fmt(stats.skipped)}
--------------------------------------------------
Execution Time:             ${stats.elapsedSeconds}s
Processing Speed:           ${Math.round(stats.totalRowsRead / (stats.elapsedSeconds || 1)).toLocaleString()} rows/s
--------------------------------------------------
Completed Successfully
==================================================
`);
}

async function main(): Promise<void> {
  console.log(`
==================================================
         VOTEWISE AI - TCPD DATA IMPORTER
==================================================
`);

  let targetFile = path.resolve(__dirname, "../../data/raw/tcpd-election-results.csv");
  let maxRows: number | undefined;
  let batchSize = 500;
  let logInterval = 100;
  let dryRun = false;
  let resume = false;
  let resetCheckpoint = false;

  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--file" && args[i + 1]) {
      targetFile = path.resolve(process.cwd(), args[i + 1]);
      i++;
    } else if (args[i] === "--limit" && args[i + 1]) {
      maxRows = parseInt(args[i + 1], 10);
      i++;
    } else if (args[i] === "--batch-size" && args[i + 1]) {
      batchSize = parseInt(args[i + 1], 10);
      i++;
    } else if (args[i] === "--log-interval" && args[i + 1]) {
      logInterval = parseInt(args[i + 1], 10);
      i++;
    } else if (args[i] === "--dry-run" || args[i] === "--validate") {
      dryRun = true;
    } else if (args[i] === "--resume") {
      resume = true;
    } else if (args[i] === "--reset-checkpoint") {
      resetCheckpoint = true;
    }
  }

  if (!fs.existsSync(targetFile)) {
    const rawDir = path.resolve(__dirname, "../../data/raw");
    if (fs.existsSync(rawDir)) {
      const csvs = fs.readdirSync(rawDir).filter((f) => f.endsWith(".csv"));
      if (csvs.length > 0) {
        targetFile = path.join(rawDir, csvs[0]);
      }
    }
  }

  if (!fs.existsSync(targetFile)) {
    logger.error(`TCPD dataset not found at: ${targetFile}`);
    logger.info("Please verify the file exists inside 'server/data/raw/' and rerun.");
    process.exit(1);
  }

  logger.info(`Source CSV: ${targetFile}`);
  if (maxRows) logger.info(`Row Limit: ${maxRows.toLocaleString()}`);
  logger.info(`Batch Size: ${batchSize}`);
  logger.info(`Progress Interval: every ${logInterval} rows`);
  if (resume) logger.info("Mode: RESUME from last checkpoint enabled");
  if (dryRun) logger.info("Mode: DRY-RUN (Validation only, DB writes skipped)");

  try {
    const stats = await tcpdImportService.import({
      filePath: targetFile,
      batchSize,
      maxRows,
      logInterval,
      dryRun,
      resume,
      resetCheckpoint,
    });

    displayProgressSummary(stats);
  } catch (error) {
    logger.error("TCPD Import execution failed:", error);
    process.exitCode = 1;
  } finally {
    await disconnectPrisma();
  }
}

main();
