import { afterEach, describe, expect, it } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import * as runtime from "../lib/runtime/index.js";

const { RUNTIME_SCHEMA_VERSION, openRuntimeSqliteStore } = runtime;

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => fs.rm(root, { recursive: true, force: true })));
});

async function makeRoot(): Promise<string> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "doc-vader-runtime-"));
  roots.push(root);
  return root;
}

describe("runtime sqlite store", () => {
  it("checks target-claim conflicts while holding the immediate transaction", async () => {
    const root = await makeRoot();
    const store = openRuntimeSqliteStore({ rootDir: root });
    try {
      const originalGetClaimByTarget = store.getClaimByTarget.bind(store);
      const originalWithTransaction = store.withTransaction.bind(store);
      let inTransaction = false;
      store.withTransaction = <T>(callback: () => T): T => originalWithTransaction(() => {
        inTransaction = true;
        try {
          return callback();
        } finally {
          inTransaction = false;
        }
      });
      store.getClaimByTarget = (targetType, targetId) => {
        expect(inTransaction).toBe(true);
        return originalGetClaimByTarget(targetType, targetId);
      };

      expect(store.acquireRuntimeClaim({
        schema_version: RUNTIME_SCHEMA_VERSION,
        target_type: "task",
        target_id: "wi-60555",
        holder: "agent",
        created_at: "2099-01-01T00:00:00.000Z",
        expires_at: "2099-01-01T01:00:00.000Z",
        entropy: "first",
      }).outcome).toBe("acquired");
      expect(store.acquireRuntimeClaim({
        schema_version: RUNTIME_SCHEMA_VERSION,
        target_type: "task",
        target_id: "wi-60555",
        holder: "other-agent",
        created_at: "2099-01-01T00:00:01.000Z",
        expires_at: "2099-01-01T01:00:01.000Z",
        entropy: "second",
      }).outcome).toBe("conflict");
    } finally {
      store.close();
    }
  });

  it("drops retired lock storage but preserves the C3 receipt and atomic claim audit", async () => {
    const root = await makeRoot();
    const runtime = path.join(root, ".doc-vader", "runtime");
    await fs.mkdir(runtime, { recursive: true });
    const databasePath = path.join(runtime, "runtime.sqlite");
    const legacy = new DatabaseSync(databasePath);
    legacy.exec(`
      CREATE TABLE runtime_migrations (id TEXT PRIMARY KEY, applied_at TEXT NOT NULL) WITHOUT ROWID;
      CREATE TABLE claims (schema_version TEXT NOT NULL, claim_token TEXT PRIMARY KEY, target_type TEXT NOT NULL, target_id TEXT NOT NULL, holder TEXT NOT NULL, expires_at TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, metadata TEXT, last_seen_at TEXT) WITHOUT ROWID;
      CREATE TABLE execution_log (id INTEGER PRIMARY KEY AUTOINCREMENT, schema_version TEXT NOT NULL, claim_token TEXT NOT NULL, target_type TEXT NOT NULL, target_id TEXT NOT NULL, state TEXT NOT NULL, reason TEXT NOT NULL, created_at TEXT NOT NULL, payload TEXT NOT NULL);
      CREATE TABLE historical_merge_manifests (claim_token TEXT PRIMARY KEY, target_id TEXT NOT NULL, commit_sha TEXT NOT NULL, changed_paths TEXT NOT NULL, verified_at TEXT NOT NULL) WITHOUT ROWID;
      CREATE VIEW runtime_claims AS SELECT *, 'active' AS state FROM claims;
      CREATE TABLE locks (key TEXT PRIMARY KEY) WITHOUT ROWID;
      CREATE TABLE claim_scope_locks (claim_token TEXT PRIMARY KEY) WITHOUT ROWID;
      CREATE TABLE runtime_lock_retirement_receipts (migration_id TEXT PRIMARY KEY, retired_at TEXT NOT NULL, locks_retired INTEGER NOT NULL, scope_locks_retired INTEGER NOT NULL) WITHOUT ROWID;
      CREATE TRIGGER reject_legacy_lock_insert BEFORE INSERT ON locks BEGIN SELECT RAISE(ABORT, 'old'); END;
      CREATE TRIGGER reject_legacy_scope_lock_insert BEFORE INSERT ON claim_scope_locks BEGIN SELECT RAISE(ABORT, 'old'); END;
    `);
    for (const id of ["0001-initial-runtime-entities", "0002-claim-last-seen", "0003-claim-scope-locks", "0004-historical-merge-manifests", "0005-retire-legacy-locks-and-fence-writers"]) {
      legacy.prepare("INSERT INTO runtime_migrations VALUES (?, ?)").run(id, "2026-01-01T00:00:00.000Z");
    }
    legacy.prepare("INSERT INTO runtime_lock_retirement_receipts VALUES (?, ?, ?, ?)").run("0005-retire-legacy-locks-and-fence-writers", "2026-01-01T00:00:00.000Z", 2, 3);
    legacy.prepare("INSERT INTO claims VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run("runtime-entity/v1", "claim-c3", "task", "wi-c3", "agent-c3", "2099-01-01T01:00:00.000Z", "2099-01-01T00:00:00.000Z", "2099-01-01T00:00:00.000Z", "{}", "2099-01-01T00:00:00.000Z");
    legacy.prepare("INSERT INTO execution_log (schema_version, claim_token, target_type, target_id, state, reason, created_at, payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run("runtime-entity/v1", "claim-c3", "task", "wi-c3", "running", "started", "2099-01-01T00:00:00.000Z", '{"detail":{"code":"x-c3"}}');
    legacy.prepare("INSERT INTO historical_merge_manifests VALUES (?, ?, ?, ?, ?)").run("claim-c3", "wi-c3", "a".repeat(40), '["backlog/c3.md"]', "2099-01-01T00:30:00.000Z");
    legacy.close();

    const store = openRuntimeSqliteStore({ rootDir: root });
    try {
      const names = store.database.prepare("SELECT name FROM sqlite_master WHERE name IN ('locks', 'claim_scope_locks', 'reject_legacy_lock_insert', 'reject_legacy_scope_lock_insert')").all();
      expect(names).toEqual([]);
      for (const name of ["RuntimeLockSchema", "RuntimeScopeLockSchema", "persistRuntimeLockForWrite", "acquireRuntimeLocks", "acquireRuntimeScopeLocks"]) {
        expect(runtime).not.toHaveProperty(name);
      }
      expect(store.database.prepare("SELECT locks_retired, scope_locks_retired FROM runtime_lock_retirement_receipts WHERE migration_id = ?").get("0005-retire-legacy-locks-and-fence-writers")).toEqual({ locks_retired: 2, scope_locks_retired: 3 });
      expect(store.getClaimByToken("claim-c3")).toMatchObject({ target_id: "wi-c3", state: "active" });
      expect(store.listExecutionLogEntries("claim-c3")).toMatchObject([{ state: "running", reason: "started" }]);
      expect(store.database.prepare("SELECT target_id, commit_sha, changed_paths FROM historical_merge_manifests WHERE claim_token = ?").get("claim-c3")).toEqual({ target_id: "wi-c3", commit_sha: "a".repeat(40), changed_paths: '["backlog/c3.md"]' });

      const result = store.acquireRuntimeClaim({
        schema_version: RUNTIME_SCHEMA_VERSION,
        target_type: "task",
        target_id: "wi-60555",
        holder: "agent",
        created_at: "2099-01-01T00:00:00.000Z",
        expires_at: "2099-01-01T01:00:00.000Z",
        entropy: "c4",
      });
      expect(result.outcome).toBe("acquired");
      expect(store.listClaims()).toHaveLength(2);
      expect(store.listExecutionLogEntries()).toEqual(expect.arrayContaining([
        expect.objectContaining({ claim_token: "claim-c3", state: "running", reason: "started" }),
        expect.objectContaining({ state: "running", reason: "started" }),
      ]));
    } finally {
      store.close();
    }
  });
});
