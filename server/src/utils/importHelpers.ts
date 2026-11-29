import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { prisma } from "../config/prisma.js";
import { logger } from "./logger.js";

/**
 * Structural record interface compatible with both validator modules
 */
export interface TcpdBatchRecord {
  state: string;
  year: number;
  level: string;
  seatNo: number | null;
  constituency: string;
  candidate: string;
  normalizedCandidate: string;
  party: string;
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
  month: number | null;
  assemblyNo: number | null;
  pollNo: number;
  delimId: number | null;
  undividedAp: boolean;
}

export interface QueuedTcpdRow {
  rowNumber: number;
  record: TcpdBatchRecord;
}

export interface ImportCounters {
  totalRowsRead: number;
  validRows: number;
  skipped: number;
  duplicates: number;
  newStates: number;
  newParties: number;
  newCandidates: number;
  newConstituencies: number;
  newElections: number;
  electionResults: number;
}

export interface ImportCheckpoint {
  filePath: string;
  fileSize: number;
  fileMtimeMs: number;
  lastProcessedRow: number;
  completed: boolean;
  counters: ImportCounters;
  updatedAt: string;
}

export interface EntityCaches {
  stateCache: Map<string, string>;
  partyCache: Map<string, string>;
  constituencyCache: BoundedMap<string, string>;
  candidateCache: BoundedMap<string, string>;
  electionCache: BoundedMap<string, string>;
}

/**
 * Bounded Map with FIFO eviction to guarantee constant upper memory bound even at 1M+ rows.
 */
export class BoundedMap<K, V> {
  private map = new Map<K, V>();

  constructor(private readonly maxSize: number) {}

  get size(): number {
    return this.map.size;
  }

  get(key: K): V | undefined {
    return this.map.get(key);
  }

  has(key: K): boolean {
    return this.map.has(key);
  }

  set(key: K, value: V): this {
    if (!this.map.has(key) && this.map.size >= this.maxSize) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey !== undefined) {
        this.map.delete(oldestKey);
      }
    }
    this.map.set(key, value);
    return this;
  }

  clear(): void {
    this.map.clear();
  }
}

export function createEntityCaches(): EntityCaches {
  return {
    stateCache: new Map<string, string>(),
    partyCache: new Map<string, string>(),
    constituencyCache: new BoundedMap<string, string>(100_000),
    candidateCache: new BoundedMap<string, string>(250_000),
    electionCache: new BoundedMap<string, string>(100_000),
  };
}

export function chunkArray<T>(items: T[], chunkSize: number): T[][] {
  if (items.length === 0) return [];
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    chunks.push(items.slice(i, i + chunkSize));
  }
  return chunks;
}

/**
 * Detects transient Neon / PostgreSQL / network errors safe to retry with backoff.
 */
export function isTransientDbError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as { code?: unknown; message?: unknown; cause?: unknown };
  const code = typeof record.code === "string" ? record.code : "";
  const message = typeof record.message === "string" ? record.message : String(err);

  // Prisma transient / pool / deadlock / connection codes
  const transientCodes = new Set([
    "P1001", // Can't reach database server
    "P1002", // Database server timed out
    "P1008", // Operations timed out
    "P1017", // Server closed connection
    "P2024", // Pool timeout
    "P2028", // Transaction API error
    "P2034", // Deadlock / write conflict
    // PostgreSQL SQLSTATE codes
    "40001", // serialization_failure
    "40P01", // deadlock_detected
    "57P01", // admin_shutdown
    "53300", // too_many_connections
    "08000",
    "08003",
    "08006",
    // Node socket / network errors
    "ECONNRESET",
    "ETIMEDOUT",
    "EPIPE",
    "ENOTFOUND",
    "EAI_AGAIN",
    "ECONNREFUSED",
  ]);

  if (transientCodes.has(code)) return true;

  const lower = message.toLowerCase();
  if (
    lower.includes("econnreset") ||
    lower.includes("etimedout") ||
    lower.includes("epipe") ||
    lower.includes("socket hang up") ||
    lower.includes("connection terminated") ||
    lower.includes("server has closed the connection") ||
    lower.includes("closed the connection") ||
    lower.includes("deadlock detected") ||
    lower.includes("could not serialize access") ||
    lower.includes("timed out fetching a new connection") ||
    lower.includes("can't reach database server") ||
    lower.includes("connection reset") ||
    lower.includes("too many connections")
  ) {
    return true;
  }

  return record.cause ? isTransientDbError(record.cause) : false;
}

export async function withRetry<T>(
  operation: () => Promise<T>,
  label: string,
  maxRetries = 5,
  baseDelayMs = 350
): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await operation();
    } catch (err) {
      attempt++;
      if (!isTransientDbError(err) || attempt > maxRetries) {
        throw err;
      }
      const jitter = Math.floor(Math.random() * 250);
      const delayMs = Math.min(10_000, baseDelayMs * Math.pow(2, attempt - 1) + jitter);
      logger.warn(
        `[Retry ${attempt}/${maxRetries}] Transient DB error during "${label}". Retrying in ${delayMs}ms...`,
        err instanceof Error ? err.message : err
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

/**
 * Pre-warms in-memory caches from existing database rows using minimal projections
 * and cursor pagination for candidates so memory stays bounded.
 */
export async function prewarmEntityCaches(caches: EntityCaches): Promise<void> {
  try {
    logger.info("Connecting to database & pre-warming entity caches...");

    const [states, parties, constituencies, elections] = await withRetry(
      () =>
        Promise.all([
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
        ]),
      "prewarm base entity caches"
    );

    for (const s of states) {
      caches.stateCache.set(s.name.toLowerCase(), s.id);
    }
    for (const p of parties) {
      caches.partyCache.set(p.abbreviation.toUpperCase(), p.id);
    }
    for (const c of constituencies) {
      caches.constituencyCache.set(
        `${c.stateId}_${c.name.toUpperCase()}_${c.level.toUpperCase()}`,
        c.id
      );
    }
    for (const e of elections) {
      const assemblyNo = e.assemblyNo ?? 0;
      caches.electionCache.set(
        `${e.year}_${e.type}_${e.stateId || "null"}_${assemblyNo}_${e.pollNo}`,
        e.id
      );
    }

    // Cursor-paginate candidates up to cache capacity so re-runs hit 100% in memory
    let lastId: string | undefined;
    const pageSize = 20_000;
    const maxPrewarmCandidates = 200_000;

    while (caches.candidateCache.size < maxPrewarmCandidates) {
      const batch = await withRetry(
        () =>
          prisma.candidate.findMany({
            take: pageSize,
            ...(lastId ? { cursor: { id: lastId }, skip: 1 } : {}),
            orderBy: { id: "asc" },
            select: { id: true, normalizedName: true, stateId: true },
          }),
        "prewarm candidate cache page"
      );

      if (batch.length === 0) break;

      for (const cand of batch) {
        if (cand.stateId) {
          caches.candidateCache.set(`${cand.normalizedName}_${cand.stateId}`, cand.id);
        }
      }

      lastId = batch[batch.length - 1].id;
      if (batch.length < pageSize) break;
    }

    logger.info(
      `Pre-warm complete: ${caches.stateCache.size} States, ${caches.partyCache.size} Parties, ${caches.constituencyCache.size} Constituencies, ${caches.electionCache.size} Elections, ${caches.candidateCache.size} Candidates cached.`
    );
  } catch (err) {
    logger.warn(
      "Could not pre-warm caches from database (continuing with empty cache):",
      err instanceof Error ? err.message : err
    );
  }
}

/**
 * Resolves States and Parties missing from caches in batched createMany + findMany calls.
 */
async function resolveBatchStatesAndParties(
  records: QueuedTcpdRow[],
  caches: EntityCaches,
  counters: ImportCounters
): Promise<void> {
  const missingStates = new Map<string, string>();
  const missingParties = new Map<string, string>();

  for (const { record } of records) {
    const stateKey = record.state.toLowerCase();
    if (!caches.stateCache.has(stateKey) && !missingStates.has(stateKey)) {
      missingStates.set(stateKey, record.state);
    }

    const partyKey = record.party.toUpperCase();
    if (!caches.partyCache.has(partyKey) && !missingParties.has(partyKey)) {
      missingParties.set(partyKey, partyKey);
    }
  }

  const tasks: Promise<void>[] = [];

  if (missingStates.size > 0) {
    const stateNames = Array.from(missingStates.values());
    tasks.push(
      withRetry(async () => {
        for (const chunk of chunkArray(stateNames, 500)) {
          const unresolved = chunk.filter((n) => !caches.stateCache.has(n.toLowerCase()));
          if (unresolved.length === 0) continue;

          const created = await prisma.state.createMany({
            data: unresolved.map((name) => ({ name })),
            skipDuplicates: true,
          });
          counters.newStates += created.count;

          const rows = await prisma.state.findMany({
            where: { name: { in: unresolved } },
            select: { id: true, name: true },
          });
          for (const row of rows) {
            caches.stateCache.set(row.name.toLowerCase(), row.id);
          }

          // Fallback for any case-variant existing records not matched by exact `IN`
          for (const name of unresolved) {
            if (!caches.stateCache.has(name.toLowerCase())) {
              const existing = await prisma.state.findFirst({
                where: { name: { equals: name, mode: "insensitive" } },
                select: { id: true },
              });
              if (existing) {
                caches.stateCache.set(name.toLowerCase(), existing.id);
              }
            }
          }
        }
      }, "batch resolve states")
    );
  }

  if (missingParties.size > 0) {
    const partyAbbrs = Array.from(missingParties.values());
    tasks.push(
      withRetry(async () => {
        for (const chunk of chunkArray(partyAbbrs, 500)) {
          const unresolved = chunk.filter((abbr) => !caches.partyCache.has(abbr));
          if (unresolved.length === 0) continue;

          const created = await prisma.party.createMany({
            data: unresolved.map((abbr) => ({ abbreviation: abbr, name: abbr })),
            skipDuplicates: true,
          });
          counters.newParties += created.count;

          const rows = await prisma.party.findMany({
            where: { abbreviation: { in: unresolved } },
            select: { id: true, abbreviation: true },
          });
          for (const row of rows) {
            caches.partyCache.set(row.abbreviation.toUpperCase(), row.id);
          }
        }
      }, "batch resolve parties")
    );
  }

  if (tasks.length > 0) {
    await Promise.all(tasks);
  }
}

/**
 * Resolves Constituencies and Elections missing from caches in batched calls.
 */
async function resolveBatchConstituenciesAndElections(
  records: QueuedTcpdRow[],
  caches: EntityCaches,
  counters: ImportCounters
): Promise<void> {
  const missingConstituencies = new Map<
    string,
    {
      name: string;
      stateId: string;
      level: string;
      seatNo: number | null;
      delimId: number | null;
      boundaryId: string | null;
      boundaryEdition: string | null;
    }
  >();

  const missingElections = new Map<
    string,
    {
      year: number;
      type: string;
      stateId: string;
      assemblyNo: number;
      pollNo: number;
      month: number | null;
    }
  >();

  for (const { record } of records) {
    const stateId = caches.stateCache.get(record.state.toLowerCase());
    if (!stateId) continue;

    const constKey = `${stateId}_${record.constituency.toUpperCase()}_${record.level.toUpperCase()}`;
    if (!caches.constituencyCache.has(constKey) && !missingConstituencies.has(constKey)) {
      missingConstituencies.set(constKey, {
        name: record.constituency,
        stateId,
        level: record.level,
        seatNo: record.seatNo,
        delimId: record.delimId,
        boundaryId: record.boundaryId,
        boundaryEdition: record.boundaryEdition,
      });
    }

    const type = record.level === "PC" ? "GE" : "AE";
    const assemblyNo = record.assemblyNo ?? 0;
    const electionKey = `${record.year}_${type}_${stateId}_${assemblyNo}_${record.pollNo}`;
    if (!caches.electionCache.has(electionKey) && !missingElections.has(electionKey)) {
      missingElections.set(electionKey, {
        year: record.year,
        type,
        stateId,
        assemblyNo,
        pollNo: record.pollNo,
        month: record.month,
      });
    }
  }

  const tasks: Promise<void>[] = [];

  if (missingConstituencies.size > 0) {
    const entries = Array.from(missingConstituencies.entries());
    tasks.push(
      withRetry(async () => {
        for (const chunk of chunkArray(entries, 400)) {
          const unresolved = chunk.filter(([key]) => !caches.constituencyCache.has(key));
          if (unresolved.length === 0) continue;

          const created = await prisma.constituency.createMany({
            data: unresolved.map(([, val]) => val),
            skipDuplicates: true,
          });
          counters.newConstituencies += created.count;

          const stateIds = Array.from(new Set(unresolved.map(([, v]) => v.stateId)));
          const names = Array.from(new Set(unresolved.map(([, v]) => v.name)));

          const rows = await prisma.constituency.findMany({
            where: {
              stateId: { in: stateIds },
              name: { in: names },
            },
            select: { id: true, stateId: true, name: true, level: true },
          });

          for (const row of rows) {
            const k = `${row.stateId}_${row.name.toUpperCase()}_${row.level.toUpperCase()}`;
            caches.constituencyCache.set(k, row.id);
          }

          // Fallback for any casing mismatches already in DB
          for (const [key, val] of unresolved) {
            if (!caches.constituencyCache.has(key)) {
              const existing = await prisma.constituency.findFirst({
                where: {
                  stateId: val.stateId,
                  level: val.level,
                  name: { equals: val.name, mode: "insensitive" },
                },
                select: { id: true },
              });
              if (existing) {
                caches.constituencyCache.set(key, existing.id);
              }
            }
          }
        }
      }, "batch resolve constituencies")
    );
  }

  if (missingElections.size > 0) {
    const entries = Array.from(missingElections.entries());
    tasks.push(
      withRetry(async () => {
        for (const chunk of chunkArray(entries, 400)) {
          const unresolved = chunk.filter(([key]) => !caches.electionCache.has(key));
          if (unresolved.length === 0) continue;

          const created = await prisma.election.createMany({
            data: unresolved.map(([, val]) => val),
            skipDuplicates: true,
          });
          counters.newElections += created.count;

          const years = Array.from(new Set(unresolved.map(([, v]) => v.year)));
          const stateIds = Array.from(new Set(unresolved.map(([, v]) => v.stateId)));

          const rows = await prisma.election.findMany({
            where: {
              year: { in: years },
              stateId: { in: stateIds },
            },
            select: {
              id: true,
              year: true,
              type: true,
              stateId: true,
              assemblyNo: true,
              pollNo: true,
            },
          });

          for (const row of rows) {
            const k = `${row.year}_${row.type}_${row.stateId || "null"}_${row.assemblyNo}_${row.pollNo}`;
            caches.electionCache.set(k, row.id);
          }
        }
      }, "batch resolve elections")
    );
  }

  if (tasks.length > 0) {
    await Promise.all(tasks);
  }
}

/**
 * Resolves Candidates in batches. Because Candidate does not have a composite unique
 * constraint in Prisma schema, lookup + createMany runs inside the retry boundary so
 * transient retries are 100% duplicate-safe and zero follow-up SELECTs are required.
 */
async function resolveBatchCandidates(
  records: QueuedTcpdRow[],
  caches: EntityCaches,
  counters: ImportCounters
): Promise<void> {
  const missing = new Map<
    string,
    {
      name: string;
      normalizedName: string;
      stateId: string;
      currentPartyId: string;
    }
  >();

  for (const { record } of records) {
    const stateId = caches.stateCache.get(record.state.toLowerCase());
    const partyId = caches.partyCache.get(record.party.toUpperCase());
    if (!stateId || !partyId) continue;

    const candKey = `${record.normalizedCandidate}_${stateId}`;
    if (!caches.candidateCache.has(candKey) && !missing.has(candKey)) {
      missing.set(candKey, {
        name: record.candidate,
        normalizedName: record.normalizedCandidate,
        stateId,
        currentPartyId: partyId,
      });
    }
  }

  if (missing.size === 0) return;

  const entries = Array.from(missing.entries());

  await withRetry(async () => {
    for (const chunk of chunkArray(entries, 400)) {
      const unresolved = chunk.filter(([key]) => !caches.candidateCache.has(key));
      if (unresolved.length === 0) continue;

      const normNames = Array.from(new Set(unresolved.map(([, v]) => v.normalizedName)));
      const stateIds = Array.from(new Set(unresolved.map(([, v]) => v.stateId)));

      // Check database in 1 batched query for any candidates evicted from bounded cache or from earlier runs
      const existing = await prisma.candidate.findMany({
        where: {
          normalizedName: { in: normNames },
          stateId: { in: stateIds },
        },
        select: { id: true, normalizedName: true, stateId: true },
      });

      for (const row of existing) {
        if (row.stateId) {
          caches.candidateCache.set(`${row.normalizedName}_${row.stateId}`, row.id);
        }
      }

      const toCreate = unresolved
        .filter(([key]) => !caches.candidateCache.has(key))
        .map(([key, val]) => ({
          key,
          data: {
            id: randomUUID(),
            name: val.name,
            normalizedName: val.normalizedName,
            stateId: val.stateId,
            currentPartyId: val.currentPartyId,
          },
        }));

      if (toCreate.length > 0) {
        await prisma.candidate.createMany({
          data: toCreate.map((item) => item.data),
        });

        for (const item of toCreate) {
          caches.candidateCache.set(item.key, item.data.id);
        }
        counters.newCandidates += toCreate.length;
      }
    }
  }, "batch resolve candidates");
}

export interface ElectionResultInsertItem {
  rowNumber: number;
  candidateName: string;
  data: {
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
  };
}

/**
 * Inserts a batch of ElectionResults with retry + recursive binary-split error isolation
 * so a single malformed record never drops or stalls an entire batch.
 */
async function insertElectionResultChunk(
  items: ElectionResultInsertItem[],
  counters: ImportCounters,
  failedLogPath: string
): Promise<void> {
  if (items.length === 0) return;

  try {
    const result = await withRetry(
      () =>
        prisma.electionResult.createMany({
          data: items.map((i) => i.data),
          skipDuplicates: true,
        }),
      `insert ${items.length} election results`
    );

    counters.electionResults += result.count;
    counters.duplicates += items.length - result.count;
  } catch (err) {
    if (items.length === 1) {
      const failed = items[0];
      counters.skipped++;
      logFailedRow(failedLogPath, failed.rowNumber, failed.candidateName, err);
      return;
    }

    // Binary split isolates bad rows in O(log B) DB calls instead of O(B) single inserts
    const mid = Math.floor(items.length / 2);
    await insertElectionResultChunk(items.slice(0, mid), counters, failedLogPath);
    await insertElectionResultChunk(items.slice(mid), counters, failedLogPath);
  }
}

/**
 * Executes a full batched entity resolution + ElectionResult bulk insert cycle.
 */
export async function processLiveBatch(
  batch: QueuedTcpdRow[],
  caches: EntityCaches,
  counters: ImportCounters,
  failedLogPath: string
): Promise<void> {
  if (batch.length === 0) return;

  await resolveBatchStatesAndParties(batch, caches, counters);
  await resolveBatchConstituenciesAndElections(batch, caches, counters);
  await resolveBatchCandidates(batch, caches, counters);

  const batchResultKeys = new Set<string>();
  const pendingInserts: ElectionResultInsertItem[] = [];

  for (const { rowNumber, record } of batch) {
    const stateId = caches.stateCache.get(record.state.toLowerCase());
    const partyId = caches.partyCache.get(record.party.toUpperCase());
    const constituencyId = stateId
      ? caches.constituencyCache.get(
          `${stateId}_${record.constituency.toUpperCase()}_${record.level.toUpperCase()}`
        )
      : undefined;
    const candidateId = stateId
      ? caches.candidateCache.get(`${record.normalizedCandidate}_${stateId}`)
      : undefined;
    const type = record.level === "PC" ? "GE" : "AE";
    const assemblyNo = record.assemblyNo ?? 0;
    const electionId = stateId
      ? caches.electionCache.get(
          `${record.year}_${type}_${stateId}_${assemblyNo}_${record.pollNo}`
        )
      : undefined;

    if (!stateId || !partyId || !constituencyId || !candidateId || !electionId) {
      counters.skipped++;
      logFailedRow(
        failedLogPath,
        rowNumber,
        record.candidate,
        new Error("Unresolved foreign key entity after batch resolution")
      );
      continue;
    }

    const uniqueKey = `${electionId}_${constituencyId}_${candidateId}`;
    if (batchResultKeys.has(uniqueKey)) {
      counters.duplicates++;
      continue;
    }
    batchResultKeys.add(uniqueKey);

    pendingInserts.push({
      rowNumber,
      candidateName: record.candidate,
      data: {
        electionId,
        constituencyId,
        candidateId,
        partyId,
        votes: record.votes,
        resultStatus: record.resultStatus,
        position: record.position,
        resultIssue: record.resultIssue,
        resultNote: record.resultNote,
        geometryStatus: record.geometryStatus,
        boundaryId: record.boundaryId,
        boundaryEdition: record.boundaryEdition,
        joinStatus: record.joinStatus,
        sourceFile: record.sourceFile,
        sourceRow: record.sourceRow,
        delimId: record.delimId,
        undividedAp: record.undividedAp,
      },
    });
  }

  for (const chunk of chunkArray(pendingInserts, 500)) {
    await insertElectionResultChunk(chunk, counters, failedLogPath);
  }
}

/**
 * In-memory dry-run batch processor (zero database writes, preserves all counts & timings).
 */
export function processDryRunBatch(
  batch: QueuedTcpdRow[],
  caches: EntityCaches,
  counters: ImportCounters,
  dryRunResultKeys: Set<string>
): void {
  for (const { record } of batch) {
    const stateKey = record.state.toLowerCase();
    let stateId = caches.stateCache.get(stateKey);
    if (!stateId) {
      stateId = `state_${caches.stateCache.size + 1}`;
      caches.stateCache.set(stateKey, stateId);
      counters.newStates++;
    }

    const partyKey = record.party.toUpperCase();
    let partyId = caches.partyCache.get(partyKey);
    if (!partyId) {
      partyId = `party_${caches.partyCache.size + 1}`;
      caches.partyCache.set(partyKey, partyId);
      counters.newParties++;
    }

    const constKey = `${stateId}_${record.constituency.toUpperCase()}_${record.level.toUpperCase()}`;
    let constituencyId = caches.constituencyCache.get(constKey);
    if (!constituencyId) {
      constituencyId = `const_${caches.constituencyCache.size + 1}`;
      caches.constituencyCache.set(constKey, constituencyId);
      counters.newConstituencies++;
    }

    const candKey = `${record.normalizedCandidate}_${stateId}`;
    let candidateId = caches.candidateCache.get(candKey);
    if (!candidateId) {
      candidateId = `cand_${caches.candidateCache.size + 1}`;
      caches.candidateCache.set(candKey, candidateId);
      counters.newCandidates++;
    }

    const type = record.level === "PC" ? "GE" : "AE";
    const assemblyNo = record.assemblyNo ?? 0;
    const electionKey = `${record.year}_${type}_${stateId}_${assemblyNo}_${record.pollNo}`;
    let electionId = caches.electionCache.get(electionKey);
    if (!electionId) {
      electionId = `elec_${caches.electionCache.size + 1}`;
      caches.electionCache.set(electionKey, electionId);
      counters.newElections++;
    }

    const uniqueKey = `${electionId}_${constituencyId}_${candidateId}`;
    if (dryRunResultKeys.has(uniqueKey)) {
      counters.duplicates++;
      continue;
    }
    if (dryRunResultKeys.size < 250_000) {
      dryRunResultKeys.add(uniqueKey);
    }
    counters.electionResults++;
  }
}

/**
 * Logs failed row details to a dedicated JSONL file without halting the import.
 */
export function logFailedRow(
  failedLogPath: string,
  rowNumber: number,
  identifier: string,
  error: unknown
): void {
  try {
    fs.mkdirSync(path.dirname(failedLogPath), { recursive: true });
    const entry = JSON.stringify({
      timestamp: new Date().toISOString(),
      rowNumber,
      identifier,
      error: error instanceof Error ? error.message : String(error),
    });
    fs.appendFileSync(failedLogPath, `${entry}\n`, "utf8");
  } catch {
    // Non-fatal if log file cannot be written
  }
}

export function getDefaultProcessedArtifactPaths(csvFilePath: string): {
  checkpointPath: string;
  failedRowsLogPath: string;
} {
  const baseName = path.basename(csvFilePath, path.extname(csvFilePath)) || "tcpd";
  const processedDir = path.resolve(path.dirname(csvFilePath), "../processed");
  return {
    checkpointPath: path.join(processedDir, `${baseName}.checkpoint.json`),
    failedRowsLogPath: path.join(processedDir, `${baseName}.failed-rows.jsonl`),
  };
}

export function loadMatchingCheckpoint(
  checkpointPath: string,
  filePath: string
): ImportCheckpoint | null {
  try {
    if (!fs.existsSync(checkpointPath) || !fs.existsSync(filePath)) return null;
    const stat = fs.statSync(filePath);
    const raw = fs.readFileSync(checkpointPath, "utf8");
    const parsed = JSON.parse(raw) as ImportCheckpoint;

    if (
      parsed.filePath === path.resolve(filePath) &&
      parsed.fileSize === stat.size &&
      parsed.fileMtimeMs === stat.mtimeMs &&
      !parsed.completed &&
      parsed.lastProcessedRow > 0
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCheckpoint(
  checkpointPath: string,
  filePath: string,
  lastProcessedRow: number,
  counters: ImportCounters,
  completed: boolean
): void {
  try {
    const dir = path.dirname(checkpointPath);
    fs.mkdirSync(dir, { recursive: true });
    const stat = fs.statSync(filePath);
    const payload: ImportCheckpoint = {
      filePath: path.resolve(filePath),
      fileSize: stat.size,
      fileMtimeMs: stat.mtimeMs,
      lastProcessedRow,
      completed,
      counters: { ...counters },
      updatedAt: new Date().toISOString(),
    };
    const tmpPath = `${checkpointPath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), "utf8");
    fs.renameSync(tmpPath, checkpointPath);
  } catch {
    // Non-fatal if checkpoint persistence fails
  }
}

export function removeCheckpoint(checkpointPath: string): void {
  try {
    if (fs.existsSync(checkpointPath)) {
      fs.unlinkSync(checkpointPath);
    }
  } catch {
    // Non-fatal
  }
}

export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return "--";
  if (totalSeconds < 60) return `${totalSeconds.toFixed(1)}s`;
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  if (mins < 60) return `${mins}m ${String(secs).padStart(2, "0")}s`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${String(remMins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
}

export function printLiveProgress(params: {
  counters: ImportCounters;
  totalTargetRows: number;
  startTimeMs: number;
  sessionRowsStart: number;
  currentBatchMs: number;
  avgBatchMs: number;
}): void {
  const {
    counters,
    totalTargetRows,
    startTimeMs,
    sessionRowsStart,
    currentBatchMs,
    avgBatchMs,
  } = params;

  const elapsedSec = Math.max(0.001, (Date.now() - startTimeMs) / 1000);
  const sessionRowsProcessed = Math.max(0, counters.totalRowsRead - sessionRowsStart);
  const rowsPerSec = Math.round(sessionRowsProcessed / elapsedSec);
  const effectiveTotal = Math.max(counters.totalRowsRead, totalTargetRows);
  const pct =
    effectiveTotal > 0
      ? Math.min(100, (counters.totalRowsRead / effectiveTotal) * 100).toFixed(2)
      : "0.00";
  const remainingRows = Math.max(0, effectiveTotal - counters.totalRowsRead);
  const etaStr =
    remainingRows === 0
      ? "0.0s"
      : rowsPerSec > 0
      ? formatDuration(remainingRows / rowsPerSec)
      : "--";

  const fmt = (n: number) => n.toLocaleString();

  console.log(
    `[Progress] ` +
      `Rows Processed: ${fmt(counters.totalRowsRead)} | ` +
      `Total Rows: ${fmt(effectiveTotal)} | ` +
      `Percentage: ${pct}% | ` +
      `Rows/sec: ${fmt(rowsPerSec)} | ` +
      `Elapsed Time: ${formatDuration(elapsedSec)} | ` +
      `Estimated Remaining Time (ETA): ${etaStr} | ` +
      `States Imported: ${fmt(counters.newStates)} | ` +
      `Parties Imported: ${fmt(counters.newParties)} | ` +
      `Candidates Imported: ${fmt(counters.newCandidates)} | ` +
      `Constituencies Imported: ${fmt(counters.newConstituencies)} | ` +
      `Elections Imported: ${fmt(counters.newElections)} | ` +
      `Election Results Imported: ${fmt(counters.electionResults)} | ` +
      `Skipped Rows: ${fmt(counters.skipped)} | ` +
      `Duplicate Rows: ${fmt(counters.duplicates)} | ` +
      `Current Batch Time: ${Math.round(currentBatchMs)}ms | ` +
      `Average Batch Time: ${Math.round(avgBatchMs)}ms`
  );
}
