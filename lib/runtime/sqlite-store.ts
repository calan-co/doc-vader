import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import {
  RUNTIME_SCHEMA_VERSION,
  assertRuntimeClaim,
  assertRuntimeExecutionLogEntry,
  type RuntimeClaim,
  type RuntimeExecutionLogEntry,
  type RuntimeExecutionReason,
  type RuntimeExecutionState,
} from "./entity-schemas.js";

export { RUNTIME_SCHEMA_VERSION } from "./entity-schemas.js";

const DEFAULT_RUNTIME_DIR = ".doc-vader/runtime";
const DEFAULT_RUNTIME_DATABASE_NAME = "runtime.sqlite";
const RUNTIME_SQLITE_BUSY_TIMEOUT_MS = 5_000;
const DEFAULT_RUNTIME_CLAIM_TTL_MINUTES = 240;
const DEFAULT_RUNTIME_CLAIM_GRACE_SECONDS = 300;

const MIGRATIONS = [
  {
    id: "0001-initial-runtime-entities",
    apply(database: DatabaseSync): void {
      database.exec(`
        CREATE TABLE IF NOT EXISTS runtime_migrations (id TEXT PRIMARY KEY, applied_at TEXT NOT NULL) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS claims (
          schema_version TEXT NOT NULL,
          claim_token TEXT PRIMARY KEY,
          target_type TEXT NOT NULL,
          target_id TEXT NOT NULL,
          holder TEXT NOT NULL,
          expires_at TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          metadata TEXT,
          UNIQUE(target_type, target_id)
        ) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS execution_log (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          schema_version TEXT NOT NULL,
          claim_token TEXT NOT NULL,
          target_type TEXT NOT NULL,
          target_id TEXT NOT NULL,
          state TEXT NOT NULL,
          reason TEXT NOT NULL,
          created_at TEXT NOT NULL,
          payload TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_execution_log_claim_token ON execution_log(claim_token);
        CREATE INDEX IF NOT EXISTS idx_execution_log_target ON execution_log(target_type, target_id);
        CREATE VIEW IF NOT EXISTS runtime_claims AS
          SELECT *, created_at AS last_seen_at,
            CASE WHEN expires_at <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now') THEN 'expired' ELSE 'active' END AS state
          FROM claims;
      `);
    },
  },
  {
    id: "0002-claim-last-seen",
    apply(database: DatabaseSync): void {
      database.exec(`
        ALTER TABLE claims ADD COLUMN last_seen_at TEXT;
        UPDATE claims SET last_seen_at = created_at WHERE last_seen_at IS NULL;
        DROP VIEW IF EXISTS runtime_claims;
        CREATE VIEW runtime_claims AS
          SELECT *, CASE WHEN expires_at <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now') THEN 'expired' ELSE 'active' END AS state
          FROM claims;
      `);
    },
  },
  // Kept as a migration receipt for stores that passed through the retired scope-lock generation.
  { id: "0003-claim-scope-locks", apply(): void {} },
  {
    id: "0004-historical-merge-manifests",
    apply(database: DatabaseSync): void {
      database.exec(`
        CREATE TABLE IF NOT EXISTS historical_merge_manifests (
          claim_token TEXT PRIMARY KEY,
          target_id TEXT NOT NULL,
          commit_sha TEXT NOT NULL,
          changed_paths TEXT NOT NULL,
          verified_at TEXT NOT NULL,
          FOREIGN KEY (claim_token) REFERENCES claims(claim_token) ON DELETE CASCADE
        ) WITHOUT ROWID;
      `);
    },
  },
  {
    id: "0005-retire-legacy-locks-and-fence-writers",
    apply(database: DatabaseSync): void {
      database.exec(`
        CREATE TABLE IF NOT EXISTS runtime_lock_retirement_receipts (
          migration_id TEXT PRIMARY KEY,
          retired_at TEXT NOT NULL,
          locks_retired INTEGER NOT NULL,
          scope_locks_retired INTEGER NOT NULL
        ) WITHOUT ROWID;
      `);
      database.prepare(`INSERT OR IGNORE INTO runtime_lock_retirement_receipts
        (migration_id, retired_at, locks_retired, scope_locks_retired) VALUES (?, ?, 0, 0)`).run(
        "0005-retire-legacy-locks-and-fence-writers", new Date().toISOString(),
      );
    },
  },
  {
    id: "0006-remove-legacy-lock-surface",
    apply(database: DatabaseSync): void {
      database.exec(`
        DROP TRIGGER IF EXISTS reject_legacy_lock_insert;
        DROP TRIGGER IF EXISTS reject_legacy_lock_update;
        DROP TRIGGER IF EXISTS reject_legacy_scope_lock_insert;
        DROP TRIGGER IF EXISTS reject_legacy_scope_lock_update;
        DROP TABLE IF EXISTS locks;
        DROP TABLE IF EXISTS claim_scope_locks;
      `);
    },
  },
] as const;

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, entry]) => `${JSON.stringify(key)}:${canonicalJson(entry)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

function transaction<T>(database: DatabaseSync, callback: () => T): T {
  database.exec("BEGIN IMMEDIATE");
  try {
    const result = callback();
    database.exec("COMMIT");
    return result;
  } catch (error) {
    try { database.exec("ROLLBACK"); } catch { /* preserve the original error */ }
    throw error;
  }
}

function historicalMergePaths(rootDir: string, commit: string): string[] | undefined {
  try {
    const values = execFileSync("git", ["--no-replace-objects", "diff", "--name-status", "-z", "--find-renames", "--ignore-submodules=none", `${commit}^1`, commit], { cwd: rootDir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split("\0").filter(Boolean);
    const paths: string[] = [];
    for (let index = 0; index < values.length;) {
      const status = values[index++]!;
      if (status.startsWith("R") || status.startsWith("C")) return undefined;
      const filePath = values[index++];
      if (!filePath) return undefined;
      paths.push(filePath);
    }
    return paths;
  } catch {
    return undefined;
  }
}

function initialize(database: DatabaseSync): void {
  transaction(database, () => {
    database.exec("CREATE TABLE IF NOT EXISTS runtime_migrations (id TEXT PRIMARY KEY, applied_at TEXT NOT NULL) WITHOUT ROWID;");
    for (const migration of MIGRATIONS) {
      if (database.prepare("SELECT 1 FROM runtime_migrations WHERE id = ?").get(migration.id)) continue;
      migration.apply(database);
      database.prepare("INSERT INTO runtime_migrations (id, applied_at) VALUES (?, ?)").run(migration.id, new Date().toISOString());
    }
  });
}

export interface RuntimeSqliteStoreOptions { rootDir?: string; runtimeDir?: string; databasePath?: string; }
export interface RuntimeClaimRecord extends RuntimeClaim { state: "active" | "expired"; }
export interface RuntimeExecutionLogRecord {
  id: number;
  schema_version: typeof RUNTIME_SCHEMA_VERSION;
  claim_token: string;
  target_type: string;
  target_id: string;
  state: RuntimeExecutionState;
  reason: RuntimeExecutionReason;
  created_at: string;
  payload: string;
}
export interface RuntimeClaimAcquisitionSeed {
  schema_version?: typeof RUNTIME_SCHEMA_VERSION;
  target_type: string;
  target_id: string;
  holder: string;
  created_at: string;
  expires_at: string;
  metadata?: Record<string, unknown>;
  entropy?: string;
}
export interface RuntimeInitialClaimAcquisitionSuccess {
  outcome: "acquired";
  claimToken: string;
  claim: RuntimeClaimRecord;
  executionLogEntry: RuntimeExecutionLogRecord;
}
export interface RuntimeInitialClaimAcquisitionConflict {
  outcome: "conflict";
  claimToken: string;
  claim: RuntimeClaim;
  executionLogEntry: RuntimeExecutionLogRecord;
}
export type RuntimeInitialClaimAcquisitionResult = RuntimeInitialClaimAcquisitionSuccess | RuntimeInitialClaimAcquisitionConflict;
export interface RuntimeExecutionHaltDetail { code: string; message?: string; [key: `x-${string}`]: unknown; }
export interface RuntimeExecutionHaltOptions { reason: Extract<RuntimeExecutionReason, "conflict" | "blocked" | "invalid" | "expired" | "revoked" | "cancelled">; detail: RuntimeExecutionHaltDetail; }
export type RuntimeExecutionHaltedReason = RuntimeExecutionHaltOptions["reason"];
export interface RuntimeExecutionTerminalResult { claimToken: string; claim: RuntimeClaimRecord; executionLogEntry: RuntimeExecutionLogRecord; }
export interface RuntimeClaimCleanupConflictDetail { claim_token: string; reason: "active" | "running"; message: string; }
export type RuntimeClaimCleanupResult = { outcome: "removed"; removed: Array<{ claimToken: string; claim: RuntimeClaimRecord }> } | { outcome: "conflict"; conflicts: RuntimeClaimCleanupConflictDetail[] };
export type RuntimeReconciledClaimReleaseResult = ({ outcome: "released" } & RuntimeExecutionTerminalResult) | { outcome: "rejected"; reason: "missing" | "active" | "foreign" | "manifest-mismatch" };

type RuntimeExecutionLogInsert = Omit<RuntimeExecutionLogEntry, "detail"> & { detail: RuntimeExecutionHaltDetail };

function toClaim(row: Record<string, unknown>): RuntimeClaimRecord {
  return {
    schema_version: row.schema_version as typeof RUNTIME_SCHEMA_VERSION,
    claim_token: row.claim_token as string,
    target_type: row.target_type as string,
    target_id: row.target_id as string,
    holder: row.holder as string,
    created_at: row.created_at as string,
    expires_at: row.expires_at as string,
    ...(typeof row.last_seen_at === "string" ? { last_seen_at: row.last_seen_at } : {}),
    ...(typeof row.metadata === "string" ? { metadata: JSON.parse(row.metadata) as Record<string, unknown> } : {}),
    state: row.state === "expired" ? "expired" : "active",
  };
}
function toLog(row: Record<string, unknown>): RuntimeExecutionLogRecord {
  return { id: Number(row.id), schema_version: row.schema_version as typeof RUNTIME_SCHEMA_VERSION, claim_token: row.claim_token as string, target_type: row.target_type as string, target_id: row.target_id as string, state: row.state as RuntimeExecutionState, reason: row.reason as RuntimeExecutionReason, created_at: row.created_at as string, payload: row.payload as string };
}

export function createRuntimeClaimToken(seed: Omit<RuntimeClaim, "claim_token"> & { entropy: string }): string {
  return createHash("sha256").update(canonicalJson(seed)).digest("hex");
}
export function getRuntimeClaimDefaultTtlMilliseconds(env: NodeJS.ProcessEnv = process.env): number {
  const seconds = Number.parseInt(env.SANDCASTLE_IDLE_TIMEOUT_SECONDS?.trim() ?? "", 10);
  return Number.isFinite(seconds) && seconds > 0 ? (seconds + DEFAULT_RUNTIME_CLAIM_GRACE_SECONDS) * 1000 : DEFAULT_RUNTIME_CLAIM_TTL_MINUTES * 60_000;
}

export class RuntimeSqliteStore {
  readonly database: DatabaseSync;
  readonly databasePath: string;
  readonly rootDir: string;

  constructor(options: RuntimeSqliteStoreOptions = {}) {
    this.rootDir = path.resolve(options.rootDir ?? process.cwd());
    this.databasePath = options.databasePath ? path.resolve(this.rootDir, options.databasePath) : path.resolve(this.rootDir, options.runtimeDir ?? DEFAULT_RUNTIME_DIR, DEFAULT_RUNTIME_DATABASE_NAME);
    mkdirSync(path.dirname(this.databasePath), { recursive: true });
    const { DatabaseSync } = process.getBuiltinModule("node:sqlite");
    this.database = new DatabaseSync(this.databasePath, { timeout: RUNTIME_SQLITE_BUSY_TIMEOUT_MS });
    this.database.exec("PRAGMA foreign_keys = ON;");
    initialize(this.database);
  }
  close(): void { this.database.close(); }
  withTransaction<T>(callback: () => T): T { return transaction(this.database, callback); }
  getClaimByToken(claimToken: string): RuntimeClaimRecord | undefined {
    const row = this.database.prepare("SELECT * FROM runtime_claims WHERE claim_token = ?").get(claimToken) as Record<string, unknown> | undefined;
    return row && toClaim(row);
  }
  getClaimByTarget(targetType: string, targetId: string): RuntimeClaimRecord | undefined {
    const row = this.database.prepare("SELECT * FROM runtime_claims WHERE target_type = ? AND target_id = ?").get(targetType, targetId) as Record<string, unknown> | undefined;
    return row && toClaim(row);
  }
  listClaims(): RuntimeClaimRecord[] { return (this.database.prepare("SELECT * FROM runtime_claims ORDER BY created_at, claim_token").all() as Record<string, unknown>[]).map(toClaim); }
  insertClaim(claim: unknown): RuntimeClaimRecord {
    assertRuntimeClaim(claim);
    this.database.prepare("INSERT INTO claims (schema_version, claim_token, target_type, target_id, holder, expires_at, created_at, updated_at, last_seen_at, metadata) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(claim.schema_version, claim.claim_token, claim.target_type, claim.target_id, claim.holder, claim.expires_at, claim.created_at, claim.created_at, claim.last_seen_at ?? claim.created_at, claim.metadata === undefined ? null : canonicalJson(claim.metadata));
    return this.getClaimByToken(claim.claim_token)!;
  }
  deleteClaim(claimToken: string): number { return Number(this.database.prepare("DELETE FROM claims WHERE claim_token = ?").run(claimToken).changes); }
  touchClaimContext(claimToken: string, options: { now?: Date; renew?: boolean; ttlMilliseconds?: number } = {}): RuntimeClaimRecord {
    const current = this.getClaimByToken(claimToken);
    if (!current) throw new Error(`Unknown runtime claim token: ${claimToken}`);
    const now = options.now ?? new Date();
    const expiresAt = options.renew ? new Date(now.getTime() + (options.ttlMilliseconds ?? getRuntimeClaimDefaultTtlMilliseconds())).toISOString() : current.expires_at;
    this.database.prepare("UPDATE claims SET last_seen_at = ?, updated_at = ?, expires_at = ? WHERE claim_token = ?").run(now.toISOString(), now.toISOString(), expiresAt, claimToken);
    return this.getClaimByToken(claimToken)!;
  }
  renewRuntimeClaim(claimToken: string, options: { now?: Date; ttlMilliseconds?: number } = {}): { outcome: "renewed"; claimToken: string; claim: RuntimeClaimRecord } {
    return { outcome: "renewed", claimToken, claim: this.touchClaimContext(claimToken, { ...options, renew: true }) };
  }
  insertExecutionLogEntry(entry: unknown): RuntimeExecutionLogRecord {
    assertRuntimeExecutionLogEntry(entry);
    const value = entry as RuntimeExecutionLogEntry;
    const result = this.database.prepare("INSERT INTO execution_log (schema_version, claim_token, target_type, target_id, state, reason, created_at, payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(value.schema_version, value.claim_token, value.target_type, value.target_id, value.state, value.reason, value.created_at, canonicalJson(value));
    return toLog(this.database.prepare("SELECT * FROM execution_log WHERE id = ?").get(result.lastInsertRowid) as Record<string, unknown>);
  }
  listExecutionLogEntries(): RuntimeExecutionLogRecord[] { return (this.database.prepare("SELECT * FROM execution_log ORDER BY created_at, id").all() as Record<string, unknown>[]).map(toLog); }
  acquireRuntimeClaim(seed: RuntimeClaimAcquisitionSeed): RuntimeInitialClaimAcquisitionResult {
    const entropy = seed.entropy ?? randomUUID();
    const claim: RuntimeClaim = { schema_version: seed.schema_version ?? RUNTIME_SCHEMA_VERSION, claim_token: createRuntimeClaimToken({ ...seed, schema_version: seed.schema_version ?? RUNTIME_SCHEMA_VERSION, entropy }), target_type: seed.target_type, target_id: seed.target_id, holder: seed.holder, created_at: seed.created_at, expires_at: seed.expires_at, ...(seed.metadata === undefined ? {} : { metadata: seed.metadata }) };
    const running = (): RuntimeExecutionLogEntry => ({ schema_version: claim.schema_version, claim_token: claim.claim_token, target_type: claim.target_type, target_id: claim.target_id, state: "running", reason: "started", created_at: claim.created_at, detail: { code: "x-runtime-claim-started", message: "Runtime claim acquired." } });
    return this.withTransaction(() => {
      if (this.getClaimByTarget(claim.target_type, claim.target_id)) {
        const executionLogEntry = this.insertExecutionLogEntry({ ...running(), state: "halted", reason: "conflict", detail: { code: "x-runtime-claim-conflict", message: "Runtime claim acquisition conflicted." } });
        return { outcome: "conflict" as const, claimToken: claim.claim_token, claim, executionLogEntry };
      }
      return { outcome: "acquired" as const, claimToken: claim.claim_token, claim: this.insertClaim(claim), executionLogEntry: this.insertExecutionLogEntry(running()) };
    });
  }
  private latestExecution(claimToken: string): RuntimeExecutionLogRecord | undefined {
    const row = this.database.prepare("SELECT * FROM execution_log WHERE claim_token = ? ORDER BY created_at DESC, id DESC LIMIT 1").get(claimToken) as Record<string, unknown> | undefined;
    return row && toLog(row);
  }
  private finish(claimToken: string, state: "completed" | "failed" | "halted", reason: RuntimeExecutionReason, detail: RuntimeExecutionHaltDetail): RuntimeExecutionTerminalResult {
    const claim = this.getClaimByToken(claimToken);
    if (!claim) throw new Error(`Unknown runtime claim token: ${claimToken}`);
    const executionLogEntry = this.withTransaction(() => {
      const entry = this.insertExecutionLogEntry({ schema_version: claim.schema_version, claim_token: claim.claim_token, target_type: claim.target_type, target_id: claim.target_id, state, reason, created_at: new Date().toISOString(), detail });
      this.deleteClaim(claimToken);
      return entry;
    });
    return { claimToken, claim, executionLogEntry };
  }
  haltRuntimeExecution(claimToken: string, options: RuntimeExecutionHaltOptions): RuntimeExecutionTerminalResult { return this.finish(claimToken, "halted", options.reason, options.detail); }
  completeRuntimeExecution(claimToken: string): RuntimeExecutionTerminalResult { return this.finish(claimToken, "completed", "success", { code: "x-runtime-claim-released", message: "Runtime claim released successfully." }); }
  failRuntimeExecution(claimToken: string): RuntimeExecutionTerminalResult { return this.finish(claimToken, "failed", "error", { code: "x-runtime-claim-failed", message: "Runtime claim failed." }); }
  reclaimExpiredRuntimeClaimForRecovery(targetType: string, targetId: string): { outcome: "not-expired" } | ({ outcome: "reclaimed" } & RuntimeExecutionTerminalResult) {
    const claim = this.getClaimByTarget(targetType, targetId);
    if (!claim || claim.state !== "expired") return { outcome: "not-expired" };
    return { outcome: "reclaimed", ...this.finish(claim.claim_token, "halted", "expired", { code: "x-runtime-expired-claim-reclaimed", message: "Expired runtime claim reclaimed during recovery." }) };
  }
  private cleanup(claimTokens: string[]): RuntimeClaimCleanupResult {
    const conflicts: RuntimeClaimCleanupConflictDetail[] = [];
    for (const claimToken of new Set(claimTokens)) {
      const claim = this.getClaimByToken(claimToken);
      if (claim?.state === "active") conflicts.push({ claim_token: claimToken, reason: "active", message: "Claim is still active and cannot be cleaned up." });
      if (claim && this.latestExecution(claimToken)?.state === "running") conflicts.push({ claim_token: claimToken, reason: "running", message: "Claim still has a running execution log entry." });
    }
    if (conflicts.length) return { outcome: "conflict", conflicts };
    return { outcome: "removed", removed: this.withTransaction(() => claimTokens.flatMap((claimToken) => { const claim = this.getClaimByToken(claimToken); if (!claim) return []; this.deleteClaim(claimToken); return [{ claimToken, claim }]; })) };
  }
  pruneRuntimeClaims(cutoff: Date): RuntimeClaimCleanupResult { return this.cleanup(this.listClaims().filter((claim) => new Date(claim.expires_at) <= cutoff).map((claim) => claim.claim_token)); }
  removeRuntimeClaim(claimToken: string): RuntimeClaimCleanupResult { return this.cleanup([claimToken]); }
  recordVerifiedHistoricalMerge(options: { taskId: string; commit: string; changedPaths: string[] }): void {
    const claim = this.getClaimByTarget("task", options.taskId);
    if (!claim || claim.state !== "active") return;
    this.database.prepare("INSERT INTO historical_merge_manifests (claim_token, target_id, commit_sha, changed_paths, verified_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(claim_token) DO NOTHING").run(claim.claim_token, options.taskId, options.commit, canonicalJson([...new Set(options.changedPaths)].sort()), new Date().toISOString());
  }
  releaseReconciledExpiredRuntimeClaim(taskId: string, claimToken: string): RuntimeReconciledClaimReleaseResult {
    return this.withTransaction(() => {
      const claim = this.getClaimByToken(claimToken);
      if (!claim) return { outcome: "rejected" as const, reason: "missing" as const };
      if (claim.state === "active") return { outcome: "rejected" as const, reason: "active" as const };
      if (claim.target_type !== "task" || claim.target_id !== taskId) return { outcome: "rejected" as const, reason: "foreign" as const };
      const manifest = this.verifiedHistoricalMerge(claimToken, claim);
      if (!manifest) return { outcome: "rejected" as const, reason: "manifest-mismatch" as const };
      const executionLogEntry = this.insertExecutionLogEntry({
        schema_version: claim.schema_version,
        claim_token: claim.claim_token,
        target_type: claim.target_type,
        target_id: claim.target_id,
        state: "completed",
        reason: "success",
        created_at: new Date().toISOString(),
        detail: {
          code: "x-runtime-reconciled-claim-released",
          message: "Expired claim released from its verified reconciliation manifest.",
          "x-reconciliation-manifest": manifest,
        },
      });
      this.deleteClaim(claimToken);
      return { outcome: "released" as const, claimToken, claim, executionLogEntry };
    });
  }
  private verifiedHistoricalMerge(claimToken: string, claim: RuntimeClaimRecord): { commit: string; changedPaths: string[] } | undefined {
    if (claim.target_type !== "task") return undefined;
    const manifest = this.database.prepare("SELECT target_id, commit_sha, changed_paths FROM historical_merge_manifests WHERE claim_token = ? AND target_id = ?").get(claimToken, claim.target_id) as Record<string, unknown> | undefined;
    if (!manifest || typeof manifest.commit_sha !== "string" || !/^[0-9a-f]{40}$/i.test(manifest.commit_sha) || typeof manifest.changed_paths !== "string") return undefined;
    let expected: unknown;
    try { expected = JSON.parse(manifest.changed_paths); } catch { return undefined; }
    if (!Array.isArray(expected) || expected.some((path) => typeof path !== "string")) return undefined;
    const actual = historicalMergePaths(this.rootDir, manifest.commit_sha);
    if (!actual || actual.length !== new Set(expected).size || actual.some((path) => !expected.includes(path))) return undefined;
    return { commit: manifest.commit_sha, changedPaths: [...new Set(expected)].sort() };
  }
}

export function openRuntimeSqliteStore(options: RuntimeSqliteStoreOptions = {}): RuntimeSqliteStore { return new RuntimeSqliteStore(options); }
