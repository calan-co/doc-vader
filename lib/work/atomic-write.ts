import { createHash } from "node:crypto";
import { lstat, readFile, realpath, rename } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { loadSqliteForJsonCommand } from "../runtime/sqlite-json.js";

export async function commitCanonicalWorkItem(options: {
  root: string;
  file: string;
  expected: Buffer;
  temp: string;
  beforeRename?: () => Promise<void>;
  stale: () => Error;
}): Promise<void> {
  loadSqliteForJsonCommand();
  const { DatabaseSync } = process.getBuiltinModule("node:sqlite");
  // ponytail: SQLite releases this transaction on crash; use per-item rows only if global contention matters.
  const database = new DatabaseSync(path.join(tmpdir(), `doc-vader-work-write-${createHash("sha256").update(options.root).digest("hex")}.sqlite`), { timeout: 5_000 });
  let transaction = false;
  const unchanged = async () => {
    if (await realpath(options.file) !== options.file || !(await lstat(options.file)).isFile() || !(await readFile(options.file)).equals(options.expected)) throw options.stale();
  };
  try {
    database.exec("BEGIN IMMEDIATE");
    transaction = true;
    await unchanged();
    await options.beforeRename?.();
    await unchanged();
    await rename(options.temp, options.file);
    database.exec("COMMIT");
    transaction = false;
  } catch (error) {
    if (transaction) try { database.exec("ROLLBACK"); } catch { /* preserve the write failure */ }
    throw error;
  } finally {
    database.close();
  }
}
