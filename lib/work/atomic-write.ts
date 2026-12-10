import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { chmod, lstat, mkdir, readFile, realpath, rename, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { TaskCommandError } from "../task/errors.js";
import { loadSqliteForJsonCommand } from "../runtime/sqlite-json.js";

const digest = (value: string) => createHash("sha256").update(value).digest("hex");
export const workWriteWorkspace = (root: string) => path.join(tmpdir(), `doc-vader-work-${digest(root)}`);
export const workWriteDatabase = (root: string, file: string) => path.join(workWriteWorkspace(root), `${digest(file)}.sqlite`);

async function secureWorkspace(root: string, file: string): Promise<string> {
  const workspace = workWriteWorkspace(root);
  await mkdir(workspace, { mode: 0o700 }).catch(error => { if (error.code !== "EEXIST") throw error; });
  const directory = await lstat(workspace);
  if (!directory.isDirectory() || directory.isSymbolicLink() || (directory.mode & 0o077) !== 0 ||
    (process.getuid && directory.uid !== process.getuid())) throw new TaskCommandError("WORK_WRITE_UNSAFE_WORKSPACE", "Work Item writer workspace is not private.");
  const database = workWriteDatabase(root, file);
  if (existsSync(database)) {
    const entry = await lstat(database);
    if (!entry.isFile() || entry.isSymbolicLink() || (entry.mode & 0o077) !== 0 ||
      (process.getuid && entry.uid !== process.getuid())) throw new TaskCommandError("WORK_WRITE_UNSAFE_WORKSPACE", "Work Item writer artifact is not private.");
  }
  return database;
}

export async function commitCanonicalWorkItem(options: {
  root: string;
  file: string;
  expected: Buffer;
  temp: string;
  beforeRename?: () => Promise<void>;
  beforeDatabaseOpen?: () => Promise<void>;
  stale: () => Error;
}): Promise<void> {
  loadSqliteForJsonCommand();
  const databasePath = await secureWorkspace(options.root, options.file);
  await options.beforeDatabaseOpen?.();
  const { DatabaseSync } = process.getBuiltinModule("node:sqlite");
  // ponytail: per-item transaction; private workspace and cleanup avoid durable lock authority.
  const database = new DatabaseSync(databasePath, { timeout: 5_000 });
  await chmod(databasePath, 0o600);
  let transaction = false;
  const unchanged = async () => {
    if (await realpath(options.file) !== options.file || !(await lstat(options.file)).isFile() || !(await readFile(options.file)).equals(options.expected)) throw options.stale();
  };
  try {
    try { database.exec("BEGIN IMMEDIATE"); } catch { throw new TaskCommandError("WORK_WRITE_BUSY", "Another write is in progress for this Work Item."); }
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
    await unlink(databasePath).catch(() => undefined);
    await unlink(`${databasePath}-journal`).catch(() => undefined);
    await unlink(`${databasePath}-shm`).catch(() => undefined);
    await unlink(`${databasePath}-wal`).catch(() => undefined);
  }
}
