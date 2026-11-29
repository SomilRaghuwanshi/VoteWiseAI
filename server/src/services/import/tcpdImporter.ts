import fs from "fs";
import { parse } from "csv-parse";
import { prisma } from "../../config/prisma.js";
import { logger } from "../../utils/logger.js";
import {
  RawTcpdRow,
  ValidatedTcpdRecord,
  validateTcpdRow,
} from "./tcpdValidator.js";

export interface ImportOptions {
  filePath: string;
  batchSize?: number;
  maxRows?: number;
  logInterval?: number;
  dryRun?: boolean;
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
  // In-Memory lookup caches to eliminate hundreds of thousands of redundant SQL queries
  private stateCache = new Map<string, string>(); // stateName -> stateId
  private partyCache = new Map<string, string>(); // partyAbbr -> partyId
  private constituencyCache = new Map<string, string>(); // `${stateId}_${name}_${level}` -> constituencyId
  private candidateCache = new Map<string, string>(); // `${normalizedName}_${stateId}` -> candidateId
  private electionCache = new Map<string, string>(); // `${year}_${type}_${stateId}_${assemblyNo}_${pollNo}` -> electionId
  private existingResultKeys = new Set<string>(); // `${electionId}_${constituencyId}_${candidateId}`

  /**
   * Warms the in-memory caches from the existing database state to ensure idempotency
   */
  private async warmCaches(): Promise<void> {
    logger.info("Warming entity caches from database...");

    const [states, parties, constituencies, elections] = await Promise.all([
      prisma.state.findMany({ select: { id: true, name: true } }),
      prisma.party.findMany({ select: { id: true, abbreviation: true } }),
      prisma.constituency.findMany({
        select: { id: true, name: true, stateId: true, level: true },
      }),
      prisma.election.findMany({
        select: {
          id: true,
          year: true,
          type: true,
          stateId: true,
          assemblyNo: true,
          pollNo: true,
        },
      }),
    ]);

    for (const s of states) {
      this.stateCache.set(s.name.toLowerCase(), s.id);
    }
    for (const p of parties) {
      this.partyCache.set(p.abbreviation.toUpperCase(), p.id);
    }
    for (const c of constituencies) {
      const key = `${c.stateId}_${c.name.toUpperCase()}_${c.level.toUpperCase()}`;
      this.constituencyCache.set(key, c.id);
    }
    for (const e of elections) {
      const key = `${e.year}_${e.type}_${e.stateId || "null"}_${e.assemblyNo || "null"}_${e.pollNo}`;
      this.electionCache.set(key, e.id);
    }

    logger.info(
      `Cache initialized: ${this.stateCache.size} states, ${this.partyCache.size} parties, ${this.constituencyCache.size} constituencies, ${this.electionCache.size} elections.`
    );
  }

  /**
   * Resolves or creates a State entity
   */
  private async resolveState(name: string, counters: { newStates: number }): Promise<string> {
    const key = name.toLowerCase();
    const cached = this.stateCache.get(key);
    if (cached) return cached;

    const state = await prisma.state.upsert({
      where: { name },
      update: {},
      create: { name },
    });

    this.stateCache.set(key, state.id);
    counters.newStates++;
    return state.id;
  }

  /**
   * Resolves or creates a Party entity
   */
  private async resolveParty(abbreviation: string, counters: { newParties: number }): Promise<string> {
    const key = abbreviation.toUpperCase();
    const cached = this.partyCache.get(key);
    if (cached) return cached;

    const party = await prisma.party.upsert({
      where: { abbreviation: key },
      update: {},
      create: {
        abbreviation: key,
        name: key, // Can be updated later with full official name
      },
    });

    this.partyCache.set(key, party.id);
    counters.newParties++;
    return party.id;
  }

  /**
   * Resolves or creates a Constituency entity
   */
  private async resolveConstituency(
    record: ValidatedTcpdRecord,
    stateId: string,
    counters: { newConstituencies: number }
  ): Promise<string> {
    const key = `${stateId}_${record.constituency.toUpperCase()}_${record.level.toUpperCase()}`;
    const cached = this.constituencyCache.get(key);
    if (cached) return cached;

    const constituency = await prisma.constituency.upsert({
      where: {
        stateId_name_level: {
          stateId,
          name: record.constituency,
          level: record.level,
        },
      },
      update: {
        seatNo: record.seatNo ?? undefined,
        delimId: record.delimId ?? undefined,
        boundaryId: record.boundaryId ?? undefined,
        boundaryEdition: record.boundaryEdition ?? undefined,
      },
      create: {
        name: record.constituency,
        stateId,
        level: record.level,
        seatNo: record.seatNo,
        delimId: record.delimId,
        boundaryId: record.boundaryId,
        boundaryEdition: record.boundaryEdition,
      },
    });

    this.constituencyCache.set(key, constituency.id);
    counters.newConstituencies++;
    return constituency.id;
  }

  /**
   * Resolves or creates a Candidate entity across election cycles
   */
  private async resolveCandidate(
    record: ValidatedTcpdRecord,
    stateId: string,
    partyId: string,
    counters: { newCandidates: number }
  ): Promise<string> {
    const key = `${record.normalizedCandidate}_${stateId}`;
    const cached = this.candidateCache.get(key);
    if (cached) return cached;

    // Check if candidate already exists in database
    let candidate = await prisma.candidate.findFirst({
      where: {
        normalizedName: record.normalizedCandidate,
        stateId,
      },
      select: { id: true },
    });

    if (!candidate) {
      candidate = await prisma.candidate.create({
        data: {
          name: record.candidate,
          normalizedName: record.normalizedCandidate,
          stateId,
          currentPartyId: partyId,
        },
        select: { id: true },
      });
      counters.newCandidates++;
    }

    this.candidateCache.set(key, candidate.id);
    return candidate.id;
  }

  /**
   * Resolves or creates an Election event entity
   */
  private async resolveElection(
    record: ValidatedTcpdRecord,
    stateId: string,
    counters: { newElections: number }
  ): Promise<string> {
    const type = record.level === "PC" ? "GE" : "AE";
    const key = `${record.year}_${type}_${stateId}_${record.assemblyNo || "null"}_${record.pollNo}`;
    const cached = this.electionCache.get(key);
    if (cached) return cached;

    const assemblyNo = record.assemblyNo ?? 0;
    const election = await prisma.election.upsert({
      where: {
        year_type_stateId_assemblyNo_pollNo: {
          year: record.year,
          type,
          stateId,
          assemblyNo,
          pollNo: record.pollNo,
        },
      },
      update: {
        month: record.month ?? undefined,
      },
      create: {
        year: record.year,
        type,
        stateId,
        assemblyNo,
        pollNo: record.pollNo,
        month: record.month,
      },
    });

    this.electionCache.set(key, election.id);
    counters.newElections++;
    return election.id;
  }

  /**
   * Dry-run resolution helpers to test & validate dataset without active database connection
   */
  private resolveDryRunState(name: string, counters: { newStates: number }): string {
    const key = name.toLowerCase();
    let id = this.stateCache.get(key);
    if (!id) {
      id = `state_${this.stateCache.size + 1}`;
      this.stateCache.set(key, id);
      counters.newStates++;
    }
    return id;
  }

  private resolveDryRunParty(abbreviation: string, counters: { newParties: number }): string {
    const key = abbreviation.toUpperCase();
    let id = this.partyCache.get(key);
    if (!id) {
      id = `party_${this.partyCache.size + 1}`;
      this.partyCache.set(key, id);
      counters.newParties++;
    }
    return id;
  }

  private resolveDryRunConstituency(
    record: ValidatedTcpdRecord,
    stateId: string,
    counters: { newConstituencies: number }
  ): string {
    const key = `${stateId}_${record.constituency.toUpperCase()}_${record.level.toUpperCase()}`;
    let id = this.constituencyCache.get(key);
    if (!id) {
      id = `const_${this.constituencyCache.size + 1}`;
      this.constituencyCache.set(key, id);
      counters.newConstituencies++;
    }
    return id;
  }

  private resolveDryRunCandidate(
    record: ValidatedTcpdRecord,
    stateId: string,
    counters: { newCandidates: number }
  ): string {
    const key = `${record.normalizedCandidate}_${stateId}`;
    let id = this.candidateCache.get(key);
    if (!id) {
      id = `cand_${this.candidateCache.size + 1}`;
      this.candidateCache.set(key, id);
      counters.newCandidates++;
    }
    return id;
  }

  private resolveDryRunElection(
    record: ValidatedTcpdRecord,
    stateId: string,
    counters: { newElections: number }
  ): string {
    const type = record.level === "PC" ? "GE" : "AE";
    const key = `${record.year}_${type}_${stateId}_${record.assemblyNo || 0}_${record.pollNo}`;
    let id = this.electionCache.get(key);
    if (!id) {
      id = `elec_${this.electionCache.size + 1}`;
      this.electionCache.set(key, id);
      counters.newElections++;
    }
    return id;
  }

  /**
   * Main streaming import function
   */
  public async importFile(options: ImportOptions): Promise<ImportSummary> {
    const { filePath, batchSize = 500, maxRows, logInterval = 5000, dryRun = false } = options;

    if (!fs.existsSync(filePath)) {
      throw new Error(`Target CSV file not found at: ${filePath}`);
    }

    const startTime = Date.now();
    logger.info(
      `Starting TCPD dataset import ${dryRun ? "[DRY-RUN / VALIDATE MODE] " : ""}from: ${filePath}`
    );

    // In non-dry-run mode, pre-populate caches from database
    if (!dryRun) {
      await this.warmCaches();
    }

    const counters = {
      totalRowsRead: 0,
      validRows: 0,
      importedResults: 0,
      skippedDuplicates: 0,
      invalidRows: 0,
      newStates: 0,
      newParties: 0,
      newConstituencies: 0,
      newCandidates: 0,
      newElections: 0,
    };

    let resultBatch: Array<{
      electionId: string;
      constituencyId: string;
      candidateId: string;
      partyId: string;
      votes: number;
      resultStatus: string | null;
      position: number | null;
      resultIssue: string | null;
      resultNote: string | null;
      geometryStatus: string | null;
      boundaryId: string | null;
      boundaryEdition: string | null;
      joinStatus: string | null;
      sourceFile: string | null;
      sourceRow: number | null;
      delimId: number | null;
      undividedAp: boolean;
    }> = [];

    const flushBatch = async () => {
      if (resultBatch.length === 0) return;

      try {
        const insertResult = await prisma.electionResult.createMany({
          data: resultBatch,
          skipDuplicates: true,
        });

        counters.importedResults += insertResult.count;
        counters.skippedDuplicates += resultBatch.length - insertResult.count;
      } catch (err) {
        logger.error(`Error flushing batch of ${resultBatch.length} results:`, err);
        // Fallback to row-by-row on unexpected batch failure
        for (const item of resultBatch) {
          try {
            await prisma.electionResult.create({
              data: item,
            });
            counters.importedResults++;
          } catch {
            counters.skippedDuplicates++;
          }
        }
      }

      resultBatch = [];
    };

    const parserStream = fs
      .createReadStream(filePath)
      .pipe(
        parse({
          columns: true,
          skip_empty_lines: true,
          trim: true,
        })
      );

    for await (const rawRow of parserStream) {
      counters.totalRowsRead++;

      if (maxRows && counters.totalRowsRead > maxRows) {
        break;
      }

      // Validate & clean row
      const validation = validateTcpdRow(rawRow as RawTcpdRow, counters.totalRowsRead);
      if (!validation.isValid || !validation.record) {
        counters.invalidRows++;
        continue;
      }

      const rec = validation.record;
      counters.validRows++;

      try {
        let stateId: string;
        let partyId: string;
        let constituencyId: string;
        let candidateId: string;
        let electionId: string;

        if (dryRun) {
          stateId = this.resolveDryRunState(rec.state, counters);
          partyId = this.resolveDryRunParty(rec.party, counters);
          constituencyId = this.resolveDryRunConstituency(rec, stateId, counters);
          candidateId = this.resolveDryRunCandidate(rec, stateId, counters);
          electionId = this.resolveDryRunElection(rec, stateId, counters);
        } else {
          stateId = await this.resolveState(rec.state, counters);
          partyId = await this.resolveParty(rec.party, counters);
          constituencyId = await this.resolveConstituency(rec, stateId, counters);
          candidateId = await this.resolveCandidate(rec, stateId, partyId, counters);
          electionId = await this.resolveElection(rec, stateId, counters);
        }

        // Dedup check in current run
        const uniqueKey = `${electionId}_${constituencyId}_${candidateId}`;
        if (this.existingResultKeys.has(uniqueKey)) {
          counters.skippedDuplicates++;
          continue;
        }
        this.existingResultKeys.add(uniqueKey);

        if (dryRun) {
          counters.importedResults++;
        } else {
          resultBatch.push({
            electionId,
            constituencyId,
            candidateId,
            partyId,
            votes: rec.votes,
            resultStatus: rec.resultStatus,
            position: rec.position,
            resultIssue: rec.resultIssue,
            resultNote: rec.resultNote,
            geometryStatus: rec.geometryStatus,
            boundaryId: rec.boundaryId,
            boundaryEdition: rec.boundaryEdition,
            joinStatus: rec.joinStatus,
            sourceFile: rec.sourceFile,
            sourceRow: rec.sourceRow,
            delimId: rec.delimId,
            undividedAp: rec.undividedAp,
          });

          if (resultBatch.length >= batchSize) {
            await flushBatch();
          }
        }

        // Periodic progress indicator
        if (counters.totalRowsRead % logInterval === 0) {
          const rate = Math.round(
            counters.totalRowsRead / ((Date.now() - startTime) / 1000)
          );
          logger.info(
            `[Progress] Processed: ${counters.totalRowsRead.toLocaleString()} rows | Imported: ${counters.importedResults.toLocaleString()} | Speed: ${rate} rows/sec`
          );
        }
      } catch (rowErr) {
        counters.invalidRows++;
        logger.warn(
          `Failed to process row ${counters.totalRowsRead} (${rec.candidate}):`,
          rowErr
        );
      }
    }

    // Flush any remaining items in buffer
    await flushBatch();

    const elapsedSeconds = parseFloat(
      ((Date.now() - startTime) / 1000).toFixed(2)
    );

    return {
      filePath,
      totalRowsRead: counters.totalRowsRead,
      validRows: counters.validRows,
      importedResults: counters.importedResults,
      skippedDuplicates: counters.skippedDuplicates,
      invalidRows: counters.invalidRows,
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
