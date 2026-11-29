import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { tcpdImporter, ImportSummary } from "../services/import/tcpdImporter.js";
import { logger } from "../utils/logger.js";
import { disconnectPrisma } from "../config/prisma.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function printBanner(): void {
  console.log(`
========================================================================
                 VOTEWISE AI - TCPD DATA IMPORTER
========================================================================
`);
}

function printSummary(summary: ImportSummary): void {
  const formatNum = (num: number) => num.toLocaleString();

  console.log(`
========================================================================
                         IMPORT SUMMARY
========================================================================
Source File:            ${path.basename(summary.filePath)}
Total Rows Read:        ${formatNum(summary.totalRowsRead)}
Valid Rows:             ${formatNum(summary.validRows)}
Invalid / Skipped Rows: ${formatNum(summary.invalidRows)}
Duplicate Results:      ${formatNum(summary.skippedDuplicates)}
Election Results Saved: ${formatNum(summary.importedResults)}
------------------------------------------------------------------------
New States Created:         ${formatNum(summary.newStatesCreated)}
New Parties Created:        ${formatNum(summary.newPartiesCreated)}
New Constituencies Created: ${formatNum(summary.newConstituenciesCreated)}
New Candidates Created:     ${formatNum(summary.newCandidatesCreated)}
New Elections Created:      ${formatNum(summary.newElectionsCreated)}
------------------------------------------------------------------------
Elapsed Time:           ${summary.elapsedSeconds}s
Throughput:             ${Math.round(summary.totalRowsRead / (summary.elapsedSeconds || 1)).toLocaleString()} rows/sec
Status:                 SUCCESS
========================================================================
`);
}

async function run(): Promise<void> {
  printBanner();

  const args = process.argv.slice(2);
  let targetFile = path.resolve(__dirname, "../../data/raw/tcpd-election-results.csv");
  let maxRows: number | undefined;
  let batchSize = 500;
  let logInterval = 100;
  let dryRun = false;
  let resume = false;
  let resetCheckpoint = false;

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
    const files = fs.readdirSync(rawDir).filter((f) => f.endsWith(".csv"));
    if (files.length > 0) {
      targetFile = path.join(rawDir, files[0]);
    } else {
      logger.error(`No CSV file found at: ${targetFile}`);
      logger.info("Please place a TCPD CSV file inside 'server/data/raw/' and rerun.");
      process.exit(1);
    }
  }

  logger.info(`Using dataset: ${targetFile}`);
  if (maxRows) logger.info(`Import limit set to: ${maxRows.toLocaleString()} rows`);
  logger.info(`Batch size: ${batchSize}`);
  logger.info(`Progress interval: every ${logInterval} rows`);
  if (resume) logger.info("Mode: RESUME from last checkpoint enabled");
  if (dryRun) logger.info(`Execution mode: DRY-RUN (Database writes skipped)`);

  try {
    const summary = await tcpdImporter.importFile({
      filePath: targetFile,
      batchSize,
      maxRows,
      logInterval,
      dryRun,
      resume,
      resetCheckpoint,
    });

    printSummary(summary);
  } catch (err) {
    logger.error("Import pipeline encountered an error:", err);
    process.exitCode = 1;
  } finally {
    await disconnectPrisma();
  }
}

run();
