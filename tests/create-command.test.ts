import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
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

function create(root: string, command = ["create", "--template", "work-item"], dest = output) {
  return spawnSync(process.execPath, ["--import", "tsx", "cli/doc-vader.ts", ...command,
    "--root", root, "--payload", "request.json", "--output", dest], { encoding: "utf8" });
}

it("creates a Work Item from the named template and reports its project-relative path", () => {
  const root = project();
  const result = create(root);
  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(result.stdout)).toEqual({ id: "wi-123", path: output });
  const doc = matter(readFileSync(path.join(root, output), "utf8"));
  expect(doc.data).toMatchObject({ ...payload.frontmatter, type: "work-item",
    $schema: "schemas/work-management/frontmatter/work-item.json" });
  expect(doc.content).toContain("## Goal\n\nCreate an example.");
  expect(doc.content).toContain("Keep this note.");
  expect(doc.content).toContain("- [x] Write the example");
  expect(doc.content).toContain("- [ ] Review the example");
  expect(doc.content).toContain("- `part_of`: `project:example`");
});

it.each([
  ["id", "backlog/archive/old.md", "---\nid: wi-123\n---\nArchived item\n"],
  ["path", output, "Already here\n"],
])("rejects an existing %s without modifying it", (reason, existing, text) => {
  const root = project();
  mkdirSync(path.join(root, "backlog/archive"));
  writeFileSync(path.join(root, existing), text);
  const result = create(root);
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr)).toMatchObject({ error: { code: "CREATE_COLLISION",
    details: { reason, id: "wi-123", path: existing } } });
  expect(readFileSync(path.join(root, existing), "utf8")).toBe(text);
  if (existing !== output) expect(() => readFileSync(path.join(root, output))).toThrow(/ENOENT/);
});

it.each([
  ["content", { ...payload, content: { ...payload.content, tasks: [] } }, "backlog/missing/123-example.md"],
  ["frontmatter", { ...payload, frontmatter: { ...payload.frontmatter, priority: "unknown" } }, output],
  ["template metadata", { ...payload, frontmatter: { ...payload.frontmatter, $content_schema: "other.json" } }, output],
  ["initial state", { ...payload, frontmatter: { ...payload.frontmatter, lifecycle: "active", status: "ready", status_reason: "approved" } }, output],
] as const)("rejects invalid %s without leaving a file or directory", (_, request, dest) => {
  const root = project();
  writeFileSync(path.join(root, "request.json"), JSON.stringify(request));
  const result = create(root, undefined, dest);
  expect(result.status).toBe(1);
  expect(JSON.parse(result.stderr).error.code).toBe("CREATE_FAILED");
  expect(readdirSync(path.join(root, "backlog"))).toEqual([]);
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
