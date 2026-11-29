import { prisma } from "../config/prisma.js";
import { logger } from "../utils/logger.js";
import { parseCsvStream } from "../utils/csvParser.js";
import {
  RawTcpdRow,
  ValidatedTcpdRecord,
  validateTcpdRecord,
} from "../utils/validators.js";

export interface TcpdImportOptions {
  filePath: string;
  batchSize?: number;
  maxRows?: number;
  logInterval?: number;
  dryRun?: boolean;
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
  // In-Memory lookup caches to eliminate redundant SQL roundtrips and guarantee O(1) resolutions
  private stateCache = new Map<string, string>(); // state_name_lower -> stateId
  private partyCache = new Map<string, string>(); // party_abbr_upper -> partyId
  private candidateCache = new Map<string, string>(); // `${normalized_name}_${stateId}` -> candidateId
  private constituencyCache = new Map<string, string>(); // `${stateId}_${constituency_upper}_${level_upper}` -> constituencyId
  private electionCache = new Map<string, string>(); // `${year}_${type}_${stateId}_${assemblyNo}_${pollNo}` -> electionId
  private processedResultKeys = new Set<string>(); // `${electionId}_${constituencyId}_${candidateId}`

  /**
   * Pre-loads existing records from PostgreSQL into memory caches.
   * Ensures idempotency across repeated runs.
   */
  public async prewarmCaches(): Promise<void> {
    try {
      logger.info("Connecting to database & pre-warming entity caches...");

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
        const key = `${e.year}_${e.type}_${e.stateId || "null"}_${e.assemblyNo}_${e.pollNo}`;
        this.electionCache.set(key, e.id);
      }

      logger.info(
        `Pre-warm complete: ${this.stateCache.size} States, ${this.partyCache.size} Parties, ${this.constituencyCache.size} Constituencies, ${this.electionCache.size} Elections cached.`
      );
    } catch (err) {
      logger.warn("Could not pre-warm caches from database (running without pre-existing cache):", err);
    }
  }

  // =========================================================================
  // STEP 1: RESOLVE STATE
  // =========================================================================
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

  // =========================================================================
  // STEP 2: RESOLVE PARTY
  // =========================================================================
  private async resolveParty(abbreviation: string, counters: { newParties: number }): Promise<string> {
    const key = abbreviation.toUpperCase();
    const cached = this.partyCache.get(key);
    if (cached) return cached;

    const party = await prisma.party.upsert({
      where: { abbreviation: key },
      update: {},
      create: {
        abbreviation: key,
        name: key,
      },
    });

    this.partyCache.set(key, party.id);
    counters.newParties++;
    return party.id;
  }

  // =========================================================================
  // STEP 3: RESOLVE CANDIDATE
  // =========================================================================
  private async resolveCandidate(
    rec: ValidatedTcpdRecord,
    stateId: string,
    partyId: string,
    counters: { newCandidates: number }
  ): Promise<string> {
    const key = `${rec.normalizedCandidate}_${stateId}`;
    const cached = this.candidateCache.get(key);
    if (cached) return cached;

    let candidate = await prisma.candidate.findFirst({
      where: {
        normalizedName: rec.normalizedCandidate,
        stateId,
      },
      select: { id: true },
    });

    if (!candidate) {
      candidate = await prisma.candidate.create({
        data: {
          name: rec.candidate,
          normalizedName: rec.normalizedCandidate,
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

  // =========================================================================
  // STEP 4: RESOLVE CONSTITUENCY
  // =========================================================================
  private async resolveConstituency(
    rec: ValidatedTcpdRecord,
    stateId: string,
    counters: { newConstituencies: number }
  ): Promise<string> {
    const key = `${stateId}_${rec.constituency.toUpperCase()}_${rec.level.toUpperCase()}`;
    const cached = this.constituencyCache.get(key);
    if (cached) return cached;

    const constituency = await prisma.constituency.upsert({
      where: {
        stateId_name_level: {
          stateId,
          name: rec.constituency,
          level: rec.level,
        },
      },
      update: {
        seatNo: rec.seatNo ?? undefined,
        delimId: rec.delimId ?? undefined,
        boundaryId: rec.boundaryId ?? undefined,
        boundaryEdition: rec.boundaryEdition ?? undefined,
      },
      create: {
        name: rec.constituency,
        stateId,
        level: rec.level,
        seatNo: rec.seatNo,
        delimId: rec.delimId,
        boundaryId: rec.boundaryId,
        boundaryEdition: rec.boundaryEdition,
      },
    });

    this.constituencyCache.set(key, constituency.id);
    counters.newConstituencies++;
    return constituency.id;
  }

  // =========================================================================
  // STEP 5: RESOLVE ELECTION
  // =========================================================================
  private async resolveElection(
    rec: ValidatedTcpdRecord,
    stateId: string,
    counters: { newElections: number }
  ): Promise<string> {
    const type = rec.level === "PC" ? "GE" : "AE";
    const key = `${rec.year}_${type}_${stateId}_${rec.assemblyNo}_${rec.pollNo}`;
    const cached = this.electionCache.get(key);
    if (cached) return cached;

    const election = await prisma.election.upsert({
      where: {
        year_type_stateId_assemblyNo_pollNo: {
          year: rec.year,
          type,
          stateId,
          assemblyNo: rec.assemblyNo,
          pollNo: rec.pollNo,
        },
      },
      update: {
        month: rec.month ?? undefined,
      },
      create: {
        year: rec.year,
        type,
        stateId,
        assemblyNo: rec.assemblyNo,
        pollNo: rec.pollNo,
        month: rec.month,
      },
    });

    this.electionCache.set(key, election.id);
    counters.newElections++;
    return election.id;
  }

  // =========================================================================
  // DRY-RUN IN-MEMORY RESOLVERS (FOR ZERO-DB TESTING & PROFILING)
  // =========================================================================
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

  private resolveDryRunCandidate(rec: ValidatedTcpdRecord, stateId: string, counters: { newCandidates: number }): string {
    const key = `${rec.normalizedCandidate}_${stateId}`;
    let id = this.candidateCache.get(key);
    if (!id) {
      id = `cand_${this.candidateCache.size + 1}`;
      this.candidateCache.set(key, id);
      counters.newCandidates++;
    }
    return id;
  }

  private resolveDryRunConstituency(rec: ValidatedTcpdRecord, stateId: string, counters: { newConstituencies: number }): string {
    const key = `${stateId}_${rec.constituency.toUpperCase()}_${rec.level.toUpperCase()}`;
    let id = this.constituencyCache.get(key);
    if (!id) {
      id = `const_${this.constituencyCache.size + 1}`;
      this.constituencyCache.set(key, id);
      counters.newConstituencies++;
    }
    return id;
  }

  private resolveDryRunElection(rec: ValidatedTcpdRecord, stateId: string, counters: { newElections: number }): string {
    const type = rec.level === "PC" ? "GE" : "AE";
    const key = `${rec.year}_${type}_${stateId}_${rec.assemblyNo}_${rec.pollNo}`;
    let id = this.electionCache.get(key);
    if (!id) {
      id = `elec_${this.electionCache.size + 1}`;
      this.electionCache.set(key, id);
      counters.newElections++;
    }
    return id;
  }

  // =========================================================================
  // MAIN IMPORT PIPELINE
  // =========================================================================
  public async import(options: TcpdImportOptions): Promise<TcpdImportStats> {
    const { filePath, batchSize = 500, maxRows, logInterval = 5000, dryRun = false } = options;

    const startTime = Date.now();
    logger.info("Reading CSV...");
    if (dryRun) {
      logger.info("Execution Mode: DRY-RUN (Database writes bypassed for validation)");
    } else {
      await this.prewarmCaches();
    }

    const counters = {
      newStates: 0,
      newParties: 0,
      newCandidates: 0,
      newConstituencies: 0,
      newElections: 0,
      electionResults: 0,
      duplicates: 0,
      skipped: 0,
      validRows: 0,
      totalRowsRead: 0,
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

    // STEP 6: BATCH INSERT ELECTION RESULTS
    const flushBatch = async () => {
      if (resultBatch.length === 0) return;

      try {
        const batchResult = await prisma.electionResult.createMany({
          data: resultBatch,
          skipDuplicates: true,
        });
        counters.electionResults += batchResult.count;
        counters.duplicates += resultBatch.length - batchResult.count;
      } catch (err) {
        logger.error(`Batch insert error for ${resultBatch.length} results; falling back to transaction`, err);
        for (const item of resultBatch) {
          try {
            await prisma.electionResult.create({ data: item });
            counters.electionResults++;
          } catch {
            counters.duplicates++;
          }
        }
      }

      resultBatch = [];
    };

    // Streaming row iteration with backpressure
    for await (const rawRow of parseCsvStream<RawTcpdRow>(filePath, { maxRows })) {
      counters.totalRowsRead++;

      // Validate & clean row
      const validation = validateTcpdRecord(rawRow, counters.totalRowsRead);
      if (!validation.isValid || !validation.data) {
        counters.skipped++;
        continue;
      }

      const rec = validation.data;
      counters.validRows++;

      try {
        let stateId: string;
        let partyId: string;
        let candidateId: string;
        let constituencyId: string;
        let electionId: string;

        if (dryRun) {
          stateId = this.resolveDryRunState(rec.state, counters);
          partyId = this.resolveDryRunParty(rec.party, counters);
          candidateId = this.resolveDryRunCandidate(rec, stateId, counters);
          constituencyId = this.resolveDryRunConstituency(rec, stateId, counters);
          electionId = this.resolveDryRunElection(rec, stateId, counters);
        } else {
          // Strict sequential entity resolution matching relational foreign keys:
          // 1. State
          stateId = await this.resolveState(rec.state, counters);
          // 2. Party
          partyId = await this.resolveParty(rec.party, counters);
          // 3. Candidate
          candidateId = await this.resolveCandidate(rec, stateId, partyId, counters);
          // 4. Constituency
          constituencyId = await this.resolveConstituency(rec, stateId, counters);
          // 5. Election
          electionId = await this.resolveElection(rec, stateId, counters);
        }

        // Prevent duplicate results within current import run
        const uniqueKey = `${electionId}_${constituencyId}_${candidateId}`;
        if (this.processedResultKeys.has(uniqueKey)) {
          counters.duplicates++;
          continue;
        }
        this.processedResultKeys.add(uniqueKey);

        if (dryRun) {
          counters.electionResults++;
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

        // Real-time progress display
        if (counters.totalRowsRead % logInterval === 0) {
          const speed = Math.round(
            counters.totalRowsRead / ((Date.now() - startTime) / 1000)
          );
          console.log(
            `[Progress] Rows: ${counters.totalRowsRead.toLocaleString()} | States: ${counters.newStates} | Parties: ${counters.newParties} | Candidates: ${counters.newCandidates.toLocaleString()} | Results: ${counters.electionResults.toLocaleString()} | Skipped: ${counters.skipped} (${speed} rows/s)`
          );
        }
      } catch (rowError) {
        counters.skipped++;
        logger.warn(`Skipping row ${counters.totalRowsRead} due to error:`, rowError);
      }
    }

    // Flush any remaining buffered results
    if (!dryRun) {
      await flushBatch();
    }

    const elapsedSeconds = parseFloat(
      ((Date.now() - startTime) / 1000).toFixed(2)
    );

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
