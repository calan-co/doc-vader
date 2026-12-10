import { createHash, randomUUID } from "node:crypto";
import { constants, existsSync } from "node:fs";
import { access, lstat, mkdir, open, readFile, realpath, unlink } from "node:fs/promises";
import path from "node:path";
import yaml from "js-yaml";
import { getClaimStatus } from "../task/claims.js";
import { TaskCommandError } from "../task/errors.js";
import { loadSchemas } from "../work-management/frontmatter-lint.js";
import { resolveCanonicalItem } from "./canonical-item.js";
import { parseDocumentFrontmatter, projectedDocumentIdentity } from "./projection.js";
import { canonicalizeWorkItemScopeRef } from "./scope-ref.js";
import { commitCanonicalWorkItem } from "./atomic-write.js";

const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const redact = (value: unknown, claim: string): unknown => {
  if (typeof value === "string") return value.replaceAll(claim, "[REDACTED]");
  if (Array.isArray(value)) return value.map(entry => redact(entry, claim));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, redact(entry, claim)]));
  return value;
};
const schema = "schemas/work-management/frontmatter/work-item.json";
const allowedLinkKeys = new Set(["pull_requests", "evidence", "reference"]);

type Operation = { op: "add" | "replace" | "remove"; path: string; value?: unknown };

function parsePointer(pointer: string): string[] {
  if (!pointer.startsWith("/")) throw new TaskCommandError("WORK_PATCH_INVALID_POINTER", "Patch paths must be RFC6901 pointers.", { path: pointer });
  return pointer.slice(1).split("/").map(segment => {
    if (/~(?![01])/.test(segment)) throw new TaskCommandError("WORK_PATCH_INVALID_POINTER", "Patch path has an invalid RFC6901 escape.", { path: pointer });
    const decoded = segment.replaceAll("~1", "/").replaceAll("~0", "~");
    if (["__proto__", "constructor", "prototype"].includes(decoded)) throw new TaskCommandError("WORK_PATCH_INVALID_POINTER", "Patch path is unsafe.", { path: pointer });
    return decoded;
  });
}

function assertAllowedPath(operation: Operation, segments: string[]): void {
  const [first, second] = segments;
  const allowed = (segments.length === 1 && ["summary", "owner", "tags"].includes(first)) ||
    (first === "links" && segments.length === 1 && operation.op !== "remove") ||
    (first === "tags" && segments.length === 2) ||
    (first === "links" && second !== undefined && allowedLinkKeys.has(second));
  if (!allowed || first === "links" && segments.length === 1 && operation.value !== undefined &&
    (typeof operation.value !== "object" || operation.value === null || Array.isArray(operation.value) || Object.keys(operation.value).some(key => !allowedLinkKeys.has(key)))) {
    throw new TaskCommandError("WORK_PATCH_PATH_FORBIDDEN", "Patch path is not metadata-authorized.", { path: operation.path });
  }
}

function parseOperations(value: unknown): Array<Operation & { segments: string[] }> {
  if (!Array.isArray(value) || value.length === 0) throw new TaskCommandError("WORK_PATCH_INVALID_OPERATIONS", "Operations must be a non-empty JSON array.");
  return value.map((raw, index) => {
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new TaskCommandError("WORK_PATCH_INVALID_OPERATIONS", "Each operation must be an object.", { index });
    const operation = raw as Record<string, unknown>;
    if (!["add", "replace", "remove"].includes(String(operation.op)) || typeof operation.path !== "string" ||
      Object.keys(operation).some(key => !["op", "path", "value"].includes(key)) ||
      (operation.op !== "remove" && !("value" in operation))) {
      throw new TaskCommandError("WORK_PATCH_INVALID_OPERATIONS", "Operations must use add, replace, or remove with RFC6901 paths.", { index });
    }
    const parsed = { op: operation.op as Operation["op"], path: operation.path, ...("value" in operation ? { value: operation.value } : {}) };
    const segments = parsePointer(parsed.path);
    assertAllowedPath(parsed, segments);
    return { ...parsed, segments };
  });
}

function applyOperation(target: Record<string, unknown>, operation: Operation & { segments: string[] }): void {
  let parent: unknown = target;
  for (const segment of operation.segments.slice(0, -1)) {
    if (typeof parent !== "object" || parent === null || !(segment in parent)) throw new TaskCommandError("WORK_PATCH_TARGET_MISSING", "Patch target does not exist.", { path: operation.path });
    parent = (parent as Record<string, unknown>)[segment];
  }
  const key = operation.segments.at(-1)!;
  if (Array.isArray(parent)) {
    if (operation.op === "add" && key === "-") { parent.push(operation.value); return; }
    if (!/^(?:0|[1-9]\d*)$/.test(key)) throw new TaskCommandError("WORK_PATCH_INVALID_POINTER", "Array patch targets must be numeric or '-'.", { path: operation.path });
    const index = Number(key);
    if (operation.op === "add") {
      if (index > parent.length) throw new TaskCommandError("WORK_PATCH_TARGET_MISSING", "Patch array index is out of range.", { path: operation.path });
      parent.splice(index, 0, operation.value);
      return;
    }
    if (index >= parent.length) throw new TaskCommandError("WORK_PATCH_TARGET_MISSING", "Patch target does not exist.", { path: operation.path });
    if (operation.op === "replace") parent[index] = operation.value;
    else parent.splice(index, 1);
    return;
  }
  if (typeof parent !== "object" || parent === null) throw new TaskCommandError("WORK_PATCH_TARGET_MISSING", "Patch target does not exist.", { path: operation.path });
  const record = parent as Record<string, unknown>;
  if (operation.op !== "add" && !Object.hasOwn(record, key)) throw new TaskCommandError("WORK_PATCH_TARGET_MISSING", "Patch target does not exist.", { path: operation.path });
  if (operation.op === "remove") delete record[key];
  else record[key] = operation.value;
}

async function assertActiveClaim(claimId: string, id: string, root: string): Promise<void> {
  const claim = await getClaimStatus(claimId, { rootDir: root });
  const claim_sha256 = digest(claimId);
  if (claim.state !== "active" || !claim.taskId) throw new TaskCommandError("WORK_PATCH_INVALID_CLAIM", "Provided claim is not active.", { claim_sha256, state: claim.state });
  if (canonicalizeWorkItemScopeRef(claim.taskId) !== id) throw new TaskCommandError("WORK_PATCH_CLAIM_MISMATCH", "Provided claim belongs to a different Work Item.", { claim_sha256, claimTaskId: claim.taskId, id });
}

export async function patchWorkMetadata(root: string, workId: string, options: { claim: string; operations: unknown }) {
  root = await realpath(root);
  const id = canonicalizeWorkItemScopeRef(workId);
  const operations = parseOperations(options.operations);
  const backlog = path.join(root, "backlog");
  if (await realpath(backlog) !== backlog) throw new Error("Unexpected backlog symlink");
  let runtime = root;
  for (const name of [".doc-vader", "runtime"]) {
    runtime = path.join(runtime, name);
    await mkdir(runtime).catch(error => { if (error.code !== "EEXIST") throw error; });
    if (await realpath(runtime) !== runtime) throw new Error(`Unexpected runtime symlink: ${name}`);
  }
  let committed = false;
  let relative: string | undefined;
  try {
      const file = await resolveCanonicalItem(root, id);
      relative = path.relative(root, file).split(path.sep).join("/");
      const bytes = await readFile(file);
      const old = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
      const { data } = parseDocumentFrontmatter(old, true);
      const header = /^(\uFEFF?---(?:ya?ml)?[ \t]*(\r?\n))[\s\S]*?\r?\n(---[ \t]*(?:\r?\n|$))/i.exec(old);
      if (!header || data.type !== "work-item" || projectedDocumentIdentity(data)?.nodeId !== id || (data.$schema !== undefined && data.$schema !== schema)) throw new Error("Not a canonical YAML Work Item");
      if (["completed", "closed", "aborted"].includes(String(data.status))) throw new TaskCommandError("WORK_PATCH_TERMINAL", "Terminal Work Items cannot receive metadata patches.", { id, status: data.status });
      const validate = loadSchemas(root).validators.get("work-item")!;
      if (validate(data) === false) throw new Error(`Invalid Work Item: ${JSON.stringify(validate.errors)}`);
      await assertActiveClaim(options.claim, id, root);
      const candidate = structuredClone(data) as Record<string, unknown>;
      for (const operation of operations) applyOperation(candidate, operation);
      const receipt = { item: id, at: new Date().toISOString(), before_sha256: digest(old), claim_sha256: digest(options.claim), operations_sha256: digest(JSON.stringify(operations.map(({ op, path: operationPath, value }) => ({ op, path: operationPath, ...(op === "remove" ? {} : { value }) })))), paths: [...new Set(operations.map(operation => operation.path))] };
      candidate.metadata_receipts = [...((candidate.metadata_receipts as unknown[] | undefined) ?? []), receipt];
      const serialized = header[1] + yaml.dump(candidate, { noRefs: true, lineWidth: -1 }).replaceAll("\n", header[2]) + header[3] + old.slice(header[0].length);
      if (validate(candidate) === false) throw new TaskCommandError("WORK_PATCH_SCHEMA_INVALID", `Invalid Work Item: ${JSON.stringify(validate.errors)}`);
      await access(file, constants.W_OK);
      const temp = path.join(runtime, `.work-patch-${randomUUID()}.tmp`);
      const handle = await open(temp, "wx", (await lstat(file)).mode & 0o777);
      try {
        try { await handle.writeFile(serialized); await handle.sync(); } finally { await handle.close(); }
        await commitCanonicalWorkItem({
          root, file, expected: bytes, temp,
          beforeRename: () => assertActiveClaim(options.claim, id, root),
          stale: () => new TaskCommandError("WORK_PATCH_STALE", "Work Item changed before commit.", { id }),
        });
        committed = true;
      } finally { if (!committed && existsSync(temp)) await unlink(temp); }
      if (process.platform !== "win32") {
        const directory = await open(backlog, "r");
        try { await directory.sync(); } finally { await directory.close(); }
      }
      if (!(await readFile(file)).equals(Buffer.from(serialized))) throw new Error("Canonical bytes differ after rename");
      return { id: data.id, path: relative, outcome: "verified", metadataReceipt: receipt };
  } catch (error) {
    const safe = error instanceof TaskCommandError
      ? new TaskCommandError(error.code, error.message.replaceAll(options.claim, "[REDACTED]"), redact(error.details, options.claim) as Record<string, unknown> | undefined)
      : new Error(String(error).replaceAll(options.claim, "[REDACTED]"));
    if (committed) throw new TaskCommandError("WORK_PATCH_COMMITTED_UNVERIFIED", "Rename committed; inspect the canonical item before retrying.", { id, path: relative, committed: true, cause: safe.message });
    throw safe;
  }
}
