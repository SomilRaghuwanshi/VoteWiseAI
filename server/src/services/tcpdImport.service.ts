import fs from "fs";
import { logger } from "../utils/logger.js";
import { countCsvDataRows, parseCsvStream } from "../utils/csvParser.js";
import {
  RawTcpdRow,
  validateTcpdRecord,
} from "../utils/validators.js";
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
} from "../utils/importHelpers.js";

export interface TcpdImportOptions {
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

export interface TcpdImportStats {
  filePath: string;
  totalRowsRead: number;
  validRows: number;
  skipped: number;
  duplicateResults: number;
  statesImported: number;
  partiesImported: number;
  candidatesImported: number;
  constituenciesImported: number;
  electionsImported: number;
  electionResultsImported: number;
  elapsedSeconds: number;
}

export class TcpdImportService {
  // Bounded O(1) in-memory lookup caches across batch boundaries
  private caches: EntityCaches = createEntityCaches();
  private warmed = false;

  /**
   * Pre-loads existing records from PostgreSQL into bounded memory caches.
   * Ensures idempotency and O(1) lookups across repeated runs.
   */
  public async prewarmCaches(): Promise<void> {
    this.caches = createEntityCaches();
    await prewarmEntityCaches(this.caches);
    this.warmed = true;
  }

  // =========================================================================
  // MAIN STREAMING & BATCHED IMPORT PIPELINE
  // =========================================================================
  public async import(options: TcpdImportOptions): Promise<TcpdImportStats> {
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

    const caches = dryRun ? createEntityCaches() : this.caches;
    const dryRunResultKeys = new Set<string>();

    logger.info("Reading CSV...");
    if (dryRun) {
      logger.info("Execution Mode: DRY-RUN (Database writes bypassed for validation)");
    } else if (!this.warmed) {
      await this.prewarmCaches();
    }

    const activeCaches = dryRun ? caches : this.caches;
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
        // Yield cleanly to prevent blocking the event loop on large dry runs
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

      // Fast-forward already-committed rows when resuming from checkpoint
      if (streamRowsSeen <= resumeFromRow) {
        continue;
      }

      counters.totalRowsRead++;

      const validation = validateTcpdRecord(rawRow, counters.totalRowsRead);
      if (!validation.isValid || !validation.data) {
        counters.skipped++;
        if (!dryRun) {
          logFailedRow(
            failedRowsLogPath,
            counters.totalRowsRead,
            rawRow.candidate || "UNKNOWN",
            validation.error || "Validation failed"
          );
        }
        emitProgressIfDue();
        continue;
      }

      counters.validRows++;
      pendingBatch.push({
        rowNumber: counters.totalRowsRead,
        record: validation.data,
      });

      if (pendingBatch.length >= safeBatchSize) {
        await flushBatch(counters.totalRowsRead);
      }

      emitProgressIfDue();
    }

    // Flush trailing partial batch
    await flushBatch(counters.totalRowsRead);

    // Ensure final progress line always reflects 100% completion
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
      skipped: counters.skipped,
      duplicateResults: counters.duplicates,
      statesImported: counters.newStates,
      partiesImported: counters.newParties,
      candidatesImported: counters.newCandidates,
      constituenciesImported: counters.newConstituencies,
      electionsImported: counters.newElections,
      electionResultsImported: counters.electionResults,
      elapsedSeconds,
    };
  }
}

export const tcpdImportService = new TcpdImportService();
