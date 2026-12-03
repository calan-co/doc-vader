import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, expect, it } from "vitest";
import matter from "gray-matter";

const output = "backlog/123-example.md";
const payload = {
  frontmatter: { id: "wi-123", title: "Example: creation", subtype: "task", priority: "medium" },
  content: {
    entityType: "work-item", goal: "Create an example.", notes: "Keep this note.",
    tasks: [{ text: "Write the example", done: true }],
    acceptanceCriteria: [{ text: "Review the example", done: false }],
    relationships: [{ type: "part_of", target: "project:example" }],
  },
};
const roots: string[] = [];
function project() {
  const root = mkdtempSync(path.join(tmpdir(), "dv-create-"));
  roots.push(root);
  mkdirSync(path.join(root, "backlog"));
  writeFileSync(path.join(root, "request.json"), JSON.stringify(payload));
  return root;
}
afterEach(() => roots.splice(0).forEach(root => rmSync(root, { recursive: true, force: true })));

function create(root: string, command = ["create", "--template", "work-item"], dest = output, input = "request.json") {
  return spawnSync(process.execPath, ["--import", "tsx", "cli/doc-vader.ts", ...command,
    "--root", root, "--payload", input, "--output", dest], { encoding: "utf8", env: { ...process.env, NODE_NO_WARNINGS: "1" } });
}

function builtCreate(root: string, command = ["create", "--template", "work-item"]) {
  const env = { ...process.env };
  delete env.NODE_NO_WARNINGS;
  delete env.NODE_OPTIONS;
  return spawnSync(process.execPath, ["dist/cli/doc-vader.js", ...command,
    "--root", root, "--payload", "request.json", "--output", output], { encoding: "utf8", env });
}

it("creates a Work Item from the named template and reports its project-relative path", () => {
  const root = project();
  const result = create(root);
  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(result.stdout)).toEqual({ id: "wi-123", path: output });
  const doc = matter(readFileSync(path.join(root, output), "utf8"));
  expect(doc.data).toMatchObject({ ...payload.frontmatter, type: "work-item",
    $schema: "schemas/work-management/frontmatter/work-item.json" });
  expect(doc.content.replaceAll("\r\n", "\n")).toContain("## Goal\n\nCreate an example.");
  expect(doc.content).toContain("Keep this note.");
  expect(doc.content).toContain("- [x] Write the example");
  expect(doc.content).toContain("- [ ] Review the example");
  expect(doc.content).toContain("- `part_of`: `project:example`");
  expect(doc.content).not.toContain("## References");
});

it("work create renders optional references allowed by the project content schema", () => {
  const root = project(), ref = "schemas/work-management/content/work-item.json";
  const schema = JSON.parse(readFileSync(ref, "utf8"));
  schema.properties.links = { $ref: "/work-management/support/common#/$defs/workItemLinks" };
  mkdirSync(path.dirname(path.join(root, ref)), { recursive: true });
  writeFileSync(path.join(root, ref), JSON.stringify(schema));
  writeFileSync(path.join(root, "request.json"), JSON.stringify({
    ...payload, content: { ...payload.content, links: { reference: ["https://example.org/spec"] } },
  }));
  const result = create(root, ["work", "create"]);
  expect(result.status, result.stderr).toBe(0);
  const doc = matter(readFileSync(path.join(root, output), "utf8"));
  expect(doc.content.replaceAll("\r\n", "\n")).toContain("## References\n\n- https://example.org/spec");
});

it.each(["---", "--- ", "---yaml", "--- YML\t"])("work create detects an alias ID with opening fence %j and a padded closing fence", opening => {
  const root = project();
  mkdirSync(path.join(root, "docs"));
  writeFileSync(path.join(root, "docs/existing.md"), `\uFEFF${opening}\r\nid: work-item:123\r\n--- \r\n`);
  const result = create(root, ["work", "create"], "backlog/new.md");
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr)).toMatchObject({ error: { code: "CREATE_COLLISION",
    details: { reason: "id", id: "wi-123", path: "docs/existing.md" } } });
  expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
});

it("finds the existing Work Item after renaming first.md to first.MD", { timeout: 15_000 }, () => {
  const root = project(), first = "backlog/first.md", renamed = "backlog/first.MD";
  const created = create(root, ["work", "create"], first);
  expect(created.status, created.stderr).toBe(0);
  renameSync(path.join(root, first), path.join(root, renamed));

  const result = create(root, ["work", "create"], "backlog/second.md");
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr)).toMatchObject({ error: { code: "CREATE_COLLISION",
    details: { reason: "id", id: "wi-123", path: renamed } } });
  expect(readdirSync(path.join(root, "backlog"))).toEqual(["first.MD"]);

  const graph = spawnSync(process.execPath, ["--import", import.meta.resolve("tsx"), path.resolve("cli/doc-vader.ts"),
    "work", "graph", "inspect", "wi:123"], { cwd: root, encoding: "utf8" });
  expect(graph.status, graph.stderr).toBe(0);
  expect(JSON.parse(graph.stdout).node.source.filePath).toBe(renamed);
});

it("work create refuses the Work Item already visible to graph inspect from JSON frontmatter", () => {
  const root = project(), existing = "docs/existing.md";
  mkdirSync(path.join(root, "docs"));
  writeFileSync(path.join(root, existing), '---json\n{"type":"work-item","id":"work-item:123","title":"Existing"}\n---\n');
  const graph = spawnSync(process.execPath, ["--import", import.meta.resolve("tsx"), path.resolve("cli/doc-vader.ts"),
    "work", "graph", "inspect", "wi:123"], { cwd: root, encoding: "utf8" });
  expect(graph.status, graph.stderr).toBe(0);
  expect(JSON.parse(graph.stdout).node.source.filePath).toBe(existing);
  const result = create(root, ["work", "create"]);
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr)).toMatchObject({ error: { code: "CREATE_COLLISION",
    details: { reason: "id", id: "wi-123", path: existing } } });
  expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
});

it.each([
  ["id", "backlog/archive/old.md", "---\nid: wi-123\n---\nArchived item\n"],
  ["id", "backlog/alias.md", "---\nid: work-item:123\n---\n"],
  ["id", "docs/nested/duplicate.md", "---\nid: wi-123\n---\n"],
  ["id", "backlog/bom.md", "\uFEFF---\r\nid: wi-123\r\n---\r\n"],
  ["path", output, "Already here\n"],
])("built create rejects an existing %s at %s without modifying it", (reason, existing, text) => {
  const root = project();
  mkdirSync(path.dirname(path.join(root, existing)), { recursive: true });
  writeFileSync(path.join(root, existing), text);
  const result = builtCreate(root);
  expect(result.status).toBe(1);
  expect(result.stdout).toBe("");
  expect(JSON.parse(result.stderr)).toMatchObject({ error: { code: "CREATE_COLLISION",
    details: { reason, id: "wi-123", path: existing } } });
  expect(readFileSync(path.join(root, existing))).toEqual(Buffer.from(text));
  if (existing !== output) expect(() => readFileSync(path.join(root, output))).toThrow(/ENOENT/);
});

it.each([
  ["content", { ...payload, content: { ...payload.content, tasks: [] } }],
  ["frontmatter", { ...payload, frontmatter: { ...payload.frontmatter, priority: "unknown" } }],
  ["template metadata", { ...payload, frontmatter: { ...payload.frontmatter, $content_schema: "other.json" } }],
  ["initial state", { ...payload, frontmatter: { ...payload.frontmatter, lifecycle: "active", status: "ready", status_reason: "approved" } }],
] as const)("built create rejects invalid %s without leaving a file or directory", (_, request) => {
  const root = project();
  writeFileSync(path.join(root, "request.json"), JSON.stringify(request));
  const result = builtCreate(root);
  expect(result.status).toBe(1);
  expect(result.stdout).toBe("");
  expect(JSON.parse(result.stderr).error.code).toBe("CREATE_FAILED");
  expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
});

it.each(["backlog/missing/new.md", "backlog/.draft.md", "backlog/new.md/", "backlog/new.md\\"])("rejects a valid payload at %s without leaving artifacts", dest => {
  const root = project();
  const result = create(root, undefined, dest);
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe("CREATE_FAILED");
  expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
});

it.each(["relative path", "symlink"])("rejects a valid payload outside the project via %s", route => {
  const root = project(), outside = project();
  const external = path.join(outside, "request.json");
  const input = route === "symlink" ? "linked.json" : path.relative(root, external);
  if (route === "symlink") symlinkSync(external, path.join(root, input), "file");
  const result = create(root, undefined, output, input);
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe("CREATE_FAILED");
  expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
});

it.each(["relative path", "symlink"])("rejects an output outside the project via %s", route => {
  const root = project(), outside = project();
  let dest = path.relative(root, path.join(outside, output));
  if (route === "symlink") {
    rmSync(path.join(root, "backlog"), { recursive: true });
    symlinkSync(path.join(outside, "backlog"), path.join(root, "backlog"), "junction");
    dest = output;
  }
  const result = create(root, undefined, dest);
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe("CREATE_FAILED");
  expect(readdirSync(path.join(outside, "backlog"))).toEqual([]);
  expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
});

it.each(["schemas", "schemas/work-management", "schemas/work-management/frontmatter", "schemas/work-management/frontmatter/work-item.json"])("refuses a project schema symlink at %s without writing output", link => {
  const root = project(), outside = project();
  const schemaPath = "schemas/work-management/frontmatter/work-item.json";
  const schema = JSON.parse(readFileSync(schemaPath, "utf8"));
  schema.allOf.push({ required: ["owner"] });
  mkdirSync(path.dirname(path.join(outside, schemaPath)), { recursive: true });
  writeFileSync(path.join(outside, schemaPath), JSON.stringify(schema));
  mkdirSync(path.dirname(path.join(root, link)), { recursive: true });
  symlinkSync(path.join(outside, link), path.join(root, link), link === schemaPath ? "file" : "junction");
  const result = create(root);
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error).toMatchObject({ code: "CREATE_FAILED", message: expect.stringContaining("schema symlink") });
  expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
});

it.each(["directory", ...(process.platform === "win32" ? [] : ["FIFO"])])("refuses a %s at the project schema override path without writing output", kind => {
  const root = project();
  const override = path.join(root, "schemas/work-management/frontmatter/work-item.json");
  mkdirSync(path.dirname(override), { recursive: true });
  if (kind === "directory") mkdirSync(override);
  else expect(spawnSync("mkfifo", [override]).status).toBe(0);
  const result = create(root);
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error).toMatchObject({ code: "CREATE_FAILED", message: expect.stringContaining("not a regular file") });
  expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
});

it.each(["schemas", "schemas/work-management", "schemas/work-management/frontmatter", "schemas/work-management/workflows/default"])("work create refuses a file in place of the schema directory %s", ancestor => {
  const root = project(), file = path.join(root, ancestor);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, "not a directory");
  const result = create(root, ["work", "create"], "backlog/test.md");
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error).toMatchObject({ code: "CREATE_FAILED", message: expect.stringContaining(ancestor.split("/").join(path.sep)) });
  expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
});

it.each([undefined, "", "   ", 123, "not-a-work-item-id", "wi:wi-"])("work create requires an ID even when the project schema only requires title (id=%j)", id => {
  const root = project(), schema = path.join(root, "schemas/work-management/frontmatter/work-item.json");
  mkdirSync(path.dirname(schema), { recursive: true });
  writeFileSync(schema, JSON.stringify({ type: "object", required: ["title"] }));
  writeFileSync(path.join(root, "request.json"), JSON.stringify({ ...payload, frontmatter: { title: "Example", id } }));

  const result = create(root, ["work", "create"]);
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error).toMatchObject({ code: "CREATE_FAILED", message: expect.stringContaining("frontmatter.id") });
  expect(result.stdout).toBe("");
  expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
});

it.each([false, true])("built work create validates an async project schema (owner present: %s)", hasOwner => {
  const root = project(), ref = "schemas/work-management/frontmatter/work-item.json";
  mkdirSync(path.join(root, path.dirname(ref)), { recursive: true });
  writeFileSync(path.join(root, ref), JSON.stringify({ $async: true, type: "object", required: ["owner"] }));
  if (hasOwner) writeFileSync(path.join(root, "request.json"), JSON.stringify({
    ...payload, frontmatter: { ...payload.frontmatter, owner: "example" },
  }));

  const result = builtCreate(root, ["work", "create"]);
  if (hasOwner) {
    expect(result.status, result.stderr).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({ id: "wi-123", path: output });
    expect(readdirSync(path.join(root, "backlog"))).toEqual([path.basename(output)]);
    expect(matter(readFileSync(path.join(root, output), "utf8")).data.owner).toBe("example");
  } else {
    expect(result.status).toBe(1);
    expect(result.stdout).toBe("");
    expect(JSON.parse(result.stderr).error).toMatchObject({ code: "CREATE_FAILED",
      message: `${ref}: data must have required property 'owner'` });
    expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
  }
});

it("validates against the declared project's schema before falling back to packaged schemas", () => {
  const root = project();
  const schemaPath = "schemas/work-management/frontmatter/work-item.json";
  const schema = JSON.parse(readFileSync(schemaPath, "utf8"));
  schema.allOf.push({ properties: { priority: { const: "critical" } } });
  mkdirSync(path.dirname(path.join(root, schemaPath)), { recursive: true });
  writeFileSync(path.join(root, schemaPath), JSON.stringify(schema));
  const result = create(root);
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error).toMatchObject({ code: "CREATE_FAILED", message: expect.stringContaining("priority") });
  expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
});

it.each(["/work-management/frontmatter/work-item", "/local/work-item"])("validates with the declared schema %s regardless of an unrelated backup", declaredId => {
  const root = project(), ref = "schemas/work-management/frontmatter/work-item.json";
  const declared = path.join(root, ref), schema = JSON.parse(readFileSync(ref, "utf8"));
  mkdirSync(path.dirname(declared), { recursive: true });
  mkdirSync(path.join(root, "schemas/frontmatter"), { recursive: true });
  writeFileSync(path.join(root, "schemas/frontmatter/backup.json"), JSON.stringify(schema));
  schema.$id = declaredId;
  schema.allOf.push({ required: ["owner"] });
  writeFileSync(declared, JSON.stringify(schema));

  const result = create(root, ["work", "create"]);
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe("CREATE_FAILED");
  expect(readdirSync(path.join(root, "backlog"))).toEqual([]);

  writeFileSync(path.join(root, "request.json"), JSON.stringify({
    ...payload, frontmatter: { ...payload.frontmatter, owner: "example" },
  }));
  const valid = create(root, ["work", "create"]);
  expect(valid.status, valid.stderr).toBe(0);
  expect(matter(readFileSync(path.join(root, output), "utf8")).data.owner).toBe("example");
  expect(JSON.parse(result.stderr).error.message).toContain("owner");
});

it("selects the declared frontmatter path even when an unused copy declares that path as its ID", () => {
  const root = project(), ref = "schemas/work-management/frontmatter/work-item.json";
  const schema = { ...JSON.parse(readFileSync(ref, "utf8")), $id: ref };
  mkdirSync(path.join(root, path.dirname(ref)), { recursive: true });
  writeFileSync(path.join(root, ref), JSON.stringify(schema));
  mkdirSync(path.join(root, "schemas/frontmatter"), { recursive: true });
  writeFileSync(path.join(root, "schemas/frontmatter/copy.JSON"), JSON.stringify({ $id: `${ref}#`, required: ["owner"] }));

  const result = create(root, ["work", "create"]);
  expect(result.status, result.stderr).toBe(0);
  expect(readdirSync(path.join(root, "backlog"))).toEqual([path.basename(output)]);
});

it.each([["json", ""], ["JSON", ""], ["JSON", "#"]])("work create refuses a duplicate referenced support ID in other-policy.%s (fragment %j)", (extension, fragment) => {
  const root = project(), ref = "schemas/work-management/contracts/work-item-structure.json";
  const declared = path.join(root, ref), schema = JSON.parse(readFileSync(ref, "utf8"));
  mkdirSync(path.dirname(declared), { recursive: true });
  writeFileSync(declared, JSON.stringify(schema));
  const other = path.join(root, `schemas/frontmatter/other-policy.${extension}`);
  mkdirSync(path.dirname(other), { recursive: true });
  writeFileSync(other, JSON.stringify({ $id: schema.$id + fragment, required: ["owner"] }));

  const result = create(root, ["work", "create"]);
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error).toMatchObject({ code: "CREATE_FAILED", message: expect.stringContaining(`Ambiguous referenced schema ${schema.$id}`) });
  expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
});

it.each([false, true])("rejects an ambiguous fragment reference to the already registered content schema (via support: %s)", viaSupport => {
  const root = project();
  const frontmatterPath = "schemas/work-management/frontmatter/work-item.json";
  const contentPath = "schemas/work-management/content/work-item.json";
  const frontmatter = JSON.parse(readFileSync(frontmatterPath, "utf8"));
  const content = JSON.parse(readFileSync(contentPath, "utf8"));
  content.$defs = { policy: { required: ["title"] } };
  const policy = { $ref: `${content.$id}#/$defs/policy` };
  const support = { $id: "/local/frontmatter-policy", allOf: [policy] };
  frontmatter.allOf.push(viaSupport ? { $ref: support.$id } : policy);
  for (const [file, schema] of [
    [frontmatterPath, frontmatter], [contentPath, content], ["schemas/frontmatter/support.json", support],
    ["schemas/frontmatter/copy.JSON", { $id: `${content.$id}#`, $defs: { policy: { required: ["owner"] } } }],
  ] as const) {
    mkdirSync(path.join(root, path.dirname(file)), { recursive: true });
    writeFileSync(path.join(root, file), JSON.stringify(schema));
  }

  const result = create(root, ["work", "create"]);
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error).toMatchObject({ code: "CREATE_FAILED", message: expect.stringContaining(`Ambiguous referenced schema ${content.$id}`) });
  expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
});

it.each([true, false])("checks duplicate embedded resource IDs only when referenced (referenced: %s)", referenced => {
  const root = project(), id = "/local/policy";
  const fm = "schemas/work-management/frontmatter/work-item.json", body = "schemas/work-management/content/work-item.json";
  const frontmatter = JSON.parse(readFileSync(fm, "utf8")), content = JSON.parse(readFileSync(body, "utf8"));
  content.$defs = { policy: { $id: id, required: ["title"] } };
  if (referenced) frontmatter.allOf.push({ $ref: id });
  for (const [file, schema] of [[fm, frontmatter], [body, content], ["schemas/frontmatter/copy.JSON", { $id: `${id}#`, required: ["owner"] }]] as const) {
    mkdirSync(path.join(root, path.dirname(file)), { recursive: true });
    writeFileSync(path.join(root, file), JSON.stringify(schema));
  }

  const result = create(root, ["work", "create"]);
  if (referenced) {
    expect(result.status).toBe(1);
    expect(JSON.parse(result.stderr).error).toMatchObject({ code: "CREATE_FAILED", message: expect.stringContaining(`Ambiguous referenced schema ${id}`) });
    expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
  } else {
    expect(result.status, result.stderr).toBe(0);
    expect(readdirSync(path.join(root, "backlog"))).toEqual([path.basename(output)]);
  }
});

it.each(["duplicate", "missing owner", "with owner"])("resolves an embedded policy relative to its bundle file: %s", scenario => {
  const root = project(), fm = "schemas/work-management/frontmatter/work-item.json";
  const dir = path.join(root, "schemas/frontmatter");
  mkdirSync(path.dirname(path.join(root, fm)), { recursive: true });
  writeFileSync(path.join(root, fm), JSON.stringify({ $ref: "../../frontmatter/policy" }));
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "bundle.json"), JSON.stringify({ $id: "bundle.json", $defs: { p: { $id: "policy", required: ["owner"] } } }));
  if (scenario === "duplicate") {
    writeFileSync(path.join(dir, "copy.JSON"), JSON.stringify({ $defs: { p: { $id: "policy#" } } }));
  } else if (scenario === "with owner") {
    writeFileSync(path.join(root, "request.json"), JSON.stringify({ ...payload, frontmatter: { ...payload.frontmatter, owner: "example" } }));
  }

  const result = create(root, ["work", "create"]);
  if (scenario === "with owner") {
    expect(result.status, result.stderr).toBe(0);
    expect(matter(readFileSync(path.join(root, output), "utf8")).data.owner).toBe("example");
  } else {
    expect(result.status, result.stderr).toBe(1);
    const message = scenario === "duplicate" ? /Ambiguous referenced schema .*schemas\/frontmatter\/policy/ : /must have required property 'owner'/;
    expect(JSON.parse(result.stderr).error).toMatchObject({ code: "CREATE_FAILED", message: expect.stringMatching(message) });
    expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
  }
});

it.each([false, true])("enforces referenced project support schemas and refuses an ambiguous support ID (embedded: %s)", embedded => {
  const root = project(), ref = "schemas/work-management/frontmatter/work-item.json";
  const schema = JSON.parse(readFileSync(ref, "utf8"));
  const dir = path.join(root, "schemas/frontmatter");
  const supportId = "/local/owner-policy";
  const policy = { $id: embedded ? "owner-policy#" : `${supportId}#`, required: ["owner"] };
  const support = embedded ? { $id: "/local/support", $defs: { policy } } : policy;
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "policy.json"), JSON.stringify(support));
  schema.allOf.push({ $ref: supportId });
  mkdirSync(path.dirname(path.join(root, ref)), { recursive: true });
  writeFileSync(path.join(root, ref), JSON.stringify(schema));
  const invalid = create(root);
  expect(invalid.status).toBe(1);
  expect(JSON.parse(invalid.stderr).error.message).toContain("must have required property 'owner'");

  writeFileSync(path.join(root, "request.json"), JSON.stringify({ ...payload, frontmatter: { ...payload.frontmatter, owner: "example" } }));
  writeFileSync(path.join(dir, "other-policy.json"), JSON.stringify({ $id: supportId }));
  const ambiguous = create(root);
  expect(ambiguous.status).toBe(1);
  expect(JSON.parse(ambiguous.stderr).error).toMatchObject({ code: "CREATE_FAILED", message: expect.stringContaining(`Ambiguous referenced schema ${supportId}`) });
  expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
});

it("resolves the declared schema path using filesystem case semantics, not the listed extension", () => {
  const root = project(), schemaPath = "schemas/work-management/frontmatter/work-item.json";
  const declared = path.join(root, schemaPath);
  const schema = JSON.parse(readFileSync(schemaPath, "utf8"));
  schema.allOf.push({ required: ["owner"] });
  mkdirSync(path.dirname(declared), { recursive: true });
  writeFileSync(path.join(path.dirname(declared), "work-item.JSON"), JSON.stringify(schema));

  const result = create(root, ["work", "create"]);
  if (existsSync(declared)) {
    expect(result.status).toBe(1);
    expect(JSON.parse(result.stderr).error).toMatchObject({ code: "CREATE_FAILED", message: expect.stringContaining("owner") });
    expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
  } else {
    // On a case-sensitive filesystem the uppercase extension denotes a different file.
    expect(result.status, result.stderr).toBe(0);
    expect(readdirSync(path.join(root, "backlog"))).toEqual([path.basename(output)]);
  }
});

it("lists supported templates and the concurrent ID limitation in create help", () => {
  const { status, stdout } = spawnSync(process.execPath, ["--import", "tsx", "cli/doc-vader.ts", "create", "--help"], { encoding: "utf8" });
  expect(status).toBe(0);
  for (const name of ["work-item", "project", "plan", "record", "release", "milestone"]) {
    expect(stdout).toContain(name);
  }
  expect(stdout).toMatch(/serialize/i);
});

it("preserves a numeric-looking Work Item title on graph readback", () => {
  const root = project();
  writeFileSync(path.join(root, "request.json"), JSON.stringify({
    ...payload, frontmatter: { ...payload.frontmatter, title: "1_500" },
  }));
  const result = create(root, ["work", "create"]);
  expect(result.status, result.stderr).toBe(0);
  const graph = spawnSync(process.execPath, ["--import", import.meta.resolve("tsx"), path.resolve("cli/doc-vader.ts"),
    "work", "graph", "inspect", "wi:123"], { cwd: root, encoding: "utf8" });
  expect(graph.status, graph.stderr).toBe(0);
  expect(JSON.parse(graph.stdout).node.label).toBe("1_500");
});

it("rejects a Record ID already projected from an unprefixed record without writing the output", () => {
  const root = project(), existing = "docs/existing.md";
  mkdirSync(path.join(root, "docs"));
  writeFileSync(path.join(root, existing), "---\ntype: record\nid: example\n---\n");
  writeFileSync(path.join(root, "request.json"), JSON.stringify({
    frontmatter: { id: "record:example", title: "Example", summary: "An observation", subtype: "evidence", lifecycle: "draft", status: "draft" },
    content: { entityType: "record", recordedAt: "2026-01-01T00:00:00Z", observation: "Observed", subjectRefs: ["project:example"] },
  }));
  const result = create(root, ["create", "--template", "record"], "backlog/new.md");
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr)).toMatchObject({ error: { code: "CREATE_COLLISION",
    details: { reason: "id", id: "record:example", path: existing } } });
  expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
});

it("creates a Release from its own schema and template", () => {
  const root = project(), dest = "backlog/release-example.md";
  writeFileSync(path.join(root, "request.json"), JSON.stringify({
    frontmatter: { id: "release:example", title: "Example", summary: "Publish an example", subtype: "incremental", lifecycle: "draft", status: "draft" },
    content: { entityType: "release", releaseObjective: "Publish an example.", releaseScope: ["CLI"], readinessGates: ["Tests pass"], rolloutNotes: ["Internal only"], relationships: payload.content.relationships },
  }));
  const result = create(root, ["create", "--template", "release"], dest);
  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(result.stdout)).toEqual({ id: "release:example", path: dest });
  const doc = matter(readFileSync(path.join(root, dest), "utf8"));
  expect(doc.data.$schema).toBe("schemas/work-management/frontmatter/release.json");
  expect(doc.content.replaceAll("\r\n", "\n")).toContain("## Release Objective\n\nPublish an example.");
});

it("work create produces the canonical bytes, result, and draft lifecycle", () => {
  const canonical = project(), alias = project();
  const expected = create(canonical);
  const actual = create(alias, ["work", "create"]);
  expect(actual.status, actual.stderr).toBe(0);
  expect(actual.stdout).toBe(expected.stdout);
  const markdown = readFileSync(path.join(alias, output), "utf8");
  expect(markdown).toBe(readFileSync(path.join(canonical, output), "utf8"));
  expect(matter(markdown).data).toMatchObject({ lifecycle: "draft", status: "draft", status_reason: "awaiting-approval" });
});
