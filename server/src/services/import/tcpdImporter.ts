import fs from "fs";
import { logger } from "../../utils/logger.js";
import { countCsvDataRows, parseCsvStream } from "../../utils/csvParser.js";
import {
  RawTcpdRow,
  validateTcpdRow,
} from "./tcpdValidator.js";
import {
  EntityCaches,
  ImportCounters,
  QueuedTcpdRow,
  createEntityCaches,
  getDefaultProcessedArtifactPaths,
  loadMatchingCheckpoint,
  logFailedRow,
  prewarmEntityCaches,
  printLiveProgress,
  processDryRunBatch,
  processLiveBatch,
  removeCheckpoint,
  saveCheckpoint,
} from "../../utils/importHelpers.js";

export interface ImportOptions {
  filePath: string;
  batchSize?: number;
  maxRows?: number;
  logInterval?: number;
  dryRun?: boolean;
  resume?: boolean;
  resetCheckpoint?: boolean;
  checkpointPath?: string;
  failedRowsLogPath?: string;
}

export interface ImportSummary {
  filePath: string;
  totalRowsRead: number;
  validRows: number;
  importedResults: number;
  skippedDuplicates: number;
  invalidRows: number;
  newStatesCreated: number;
  newPartiesCreated: number;
  newConstituenciesCreated: number;
  newCandidatesCreated: number;
  newElectionsCreated: number;
  elapsedSeconds: number;
}

export class TcpdImporterService {
  // Bounded O(1) lookup caches across batch boundaries
  private caches: EntityCaches = createEntityCaches();

  /**
   * Warms the bounded in-memory caches from existing database state to ensure idempotency.
   */
  private async warmCaches(): Promise<void> {
    this.caches = createEntityCaches();
    await prewarmEntityCaches(this.caches);
  }

  /**
   * Main streaming & batched import function optimized for Neon serverless PostgreSQL.
   */
  public async importFile(options: ImportOptions): Promise<ImportSummary> {
    const {
      filePath,
      batchSize = 500,
      maxRows,
      logInterval = 100,
      dryRun = false,
      resume = false,
      resetCheckpoint = false,
      checkpointPath: customCheckpointPath,
      failedRowsLogPath: customFailedLogPath,
    } = options;

    if (!fs.existsSync(filePath)) {
      throw new Error(`Target CSV file not found at: ${filePath}`);
    }

    const safeBatchSize = Math.max(1, Math.min(2000, batchSize));
    const safeLogInterval = Math.max(1, logInterval);
    const defaults = getDefaultProcessedArtifactPaths(filePath);
    const checkpointPath = customCheckpointPath || defaults.checkpointPath;
    const failedRowsLogPath = customFailedLogPath || defaults.failedRowsLogPath;

    if (resetCheckpoint) {
      removeCheckpoint(checkpointPath);
    }

    const rawFileRows = await countCsvDataRows(filePath);
    const totalTargetRows = maxRows ? Math.min(rawFileRows, maxRows) : rawFileRows;

    const counters: ImportCounters = {
      totalRowsRead: 0,
      validRows: 0,
      skipped: 0,
      duplicates: 0,
      newStates: 0,
      newParties: 0,
      newCandidates: 0,
      newConstituencies: 0,
      newElections: 0,
      electionResults: 0,
    };

    let resumeFromRow = 0;
    if (!dryRun) {
      const existingCheckpoint = loadMatchingCheckpoint(checkpointPath, filePath);
      if (resume && existingCheckpoint) {
        if (!maxRows || existingCheckpoint.lastProcessedRow < maxRows) {
          resumeFromRow = existingCheckpoint.lastProcessedRow;
          Object.assign(counters, existingCheckpoint.counters);
          logger.info(
            `Resuming from checkpoint at row ${resumeFromRow.toLocaleString()} (previously imported ${counters.electionResults.toLocaleString()} results).`
          );
        }
      } else if (existingCheckpoint && !resume) {
        logger.info(
          `Found incomplete checkpoint at row ${existingCheckpoint.lastProcessedRow.toLocaleString()}. Running idempotently from row 1 with skipDuplicates (pass --resume to fast-forward).`
        );
      }
    }

    logger.info(
      `Starting TCPD dataset import ${dryRun ? "[DRY-RUN / VALIDATE MODE] " : ""}from: ${filePath}`
    );

    const activeCaches = dryRun ? createEntityCaches() : (await this.warmCaches(), this.caches);
    const dryRunResultKeys = new Set<string>();

    const startTimeMs = Date.now();
    const sessionRowsStart = resumeFromRow;
    let pendingBatch: QueuedTcpdRow[] = [];
    let currentBatchMs = 0;
    let totalBatchMs = 0;
    let batchCount = 0;
    let streamRowsSeen = 0;
    let lastLoggedRow = resumeFromRow;

    const flushBatch = async (lastRowInStream: number) => {
      if (pendingBatch.length === 0) return;

      const batchStart = Date.now();
      if (dryRun) {
        processDryRunBatch(pendingBatch, activeCaches, counters, dryRunResultKeys);
        await new Promise<void>((resolve) => setImmediate(resolve));
      } else {
        await processLiveBatch(pendingBatch, activeCaches, counters, failedRowsLogPath);
        saveCheckpoint(checkpointPath, filePath, lastRowInStream, counters, false);
      }

      currentBatchMs = Date.now() - batchStart;
      totalBatchMs += currentBatchMs;
      batchCount++;
      pendingBatch = [];
    };

    const emitProgressIfDue = (force = false, effectiveTotal = totalTargetRows) => {
      const processedSinceResume = counters.totalRowsRead - resumeFromRow;
      if (
        force ||
        (processedSinceResume > 0 &&
          counters.totalRowsRead > lastLoggedRow &&
          counters.totalRowsRead % safeLogInterval === 0)
      ) {
        lastLoggedRow = counters.totalRowsRead;
        const avgBatchMs = batchCount > 0 ? totalBatchMs / batchCount : 0;
        printLiveProgress({
          counters,
          totalTargetRows: effectiveTotal,
          startTimeMs,
          sessionRowsStart,
          currentBatchMs,
          avgBatchMs,
        });
      }
    };

    for await (const rawRow of parseCsvStream<RawTcpdRow>(filePath, { maxRows })) {
      streamRowsSeen++;

      if (streamRowsSeen <= resumeFromRow) {
        continue;
      }

      counters.totalRowsRead++;

      const validation = validateTcpdRow(rawRow, counters.totalRowsRead);
      if (!validation.isValid || !validation.record) {
        counters.skipped++;
        if (!dryRun) {
          logFailedRow(
            failedRowsLogPath,
            counters.totalRowsRead,
            rawRow.candidate || "UNKNOWN",
            validation.reason || "Validation failed"
          );
        }
        emitProgressIfDue();
        continue;
      }

      counters.validRows++;
      pendingBatch.push({
        rowNumber: counters.totalRowsRead,
        record: validation.record,
      });

      if (pendingBatch.length >= safeBatchSize) {
        await flushBatch(counters.totalRowsRead);
      }

      emitProgressIfDue();
    }

    await flushBatch(counters.totalRowsRead);

    if (counters.totalRowsRead > lastLoggedRow) {
      emitProgressIfDue(true, counters.totalRowsRead);
    }

    if (!dryRun) {
      saveCheckpoint(checkpointPath, filePath, counters.totalRowsRead, counters, true);
    }

    const elapsedSeconds = parseFloat(((Date.now() - startTimeMs) / 1000).toFixed(2));

    return {
      filePath,
      totalRowsRead: counters.totalRowsRead,
      validRows: counters.validRows,
      importedResults: counters.electionResults,
      skippedDuplicates: counters.duplicates,
      invalidRows: counters.skipped,
      newStatesCreated: counters.newStates,
      newPartiesCreated: counters.newParties,
      newConstituenciesCreated: counters.newConstituencies,
      newCandidatesCreated: counters.newCandidates,
      newElectionsCreated: counters.newElections,
      elapsedSeconds,
    };
  }
}

export const tcpdImporter = new TcpdImporterService();
