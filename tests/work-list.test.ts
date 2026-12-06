import { describe, expect, it, vi } from "vitest";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import * as projectionModule from "../lib/work/projection.js";
import { listWorkModels } from "../lib/work/index.js";

async function mkTmpRoot(): Promise<string> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "doc-vader-work-list-"));
  await fs.mkdir(path.join(root, "backlog"), { recursive: true });
  await fs.mkdir(path.join(root, ".doc-vader"), { recursive: true });
  await fs.mkdir(path.join(root, "docs"), { recursive: true });
  await fs.writeFile(
    path.join(root, ".doc-vader/backlog-consumer.json"),
    JSON.stringify(
      {
        roots: {
          backlog: "backlog",
          active: "backlog",
          archive: "backlog/archive",
          records: "backlog/records",
          audit: "backlog/audit",
        },
      },
      null,
      2,
    ),
    "utf8",
  );
  return root;
}

async function writeTask(root: string, fileName: string, frontmatter: string): Promise<void> {
  await fs.writeFile(
    path.join(root, "backlog", fileName),
    `---\n${frontmatter.trim()}\n---\n`,
    "utf8",
  );
}

describe("graph-backed work list", () => {
  it("skips malformed non-work documents with an actionable warning", async () => {
    const root = await mkTmpRoot();
    const warning = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      await writeTask(
        root,
        "100-backlog-item.md",
        `id: wi-100
title: Backlog Item
type: work-item
lifecycle: active
status: ready`,
      );
      await fs.writeFile(
        path.join(root, "docs", "malformed.md"),
        "---\nid: doc-malformed\ntitle: malformed\npurpose: text: nested mapping\n---\n",
        "utf8",
      );

      await expect(listWorkModels({ rootDir: root })).resolves.toMatchObject([
        { id: "wi-100" },
      ]);
      expect(warning).toHaveBeenCalledWith(
        expect.stringMatching(/Skipped malformed frontmatter in docs\/malformed\.md \(at line \d+, column \d+\)/u),
      );
      expect(warning.mock.calls.flat().join("\n")).not.toContain("text: nested mapping");
    } finally {
      warning.mockRestore();
      await fs.rm(root, { recursive: true, force: true });
    }
  });

  it("projects the work graph before hydrating listed work items", async () => {
    const root = await mkTmpRoot();
    try {
      await writeTask(
        root,
        "100-backlog-item.md",
        `id: wi-100
title: Backlog Item
type: work-item
lifecycle: active
status: ready
links:
  depends_on: ['[[wi-99]]']`,
      );
      await writeTask(root, "99-dependency.md", `id: wi-99
title: Dependency
type: work-item
lifecycle: active
status: completed`);

      const projectSpy = vi.spyOn(projectionModule, "projectWorkGraph");
      const tasks = await listWorkModels({ rootDir: root });

      expect(projectSpy).toHaveBeenCalledTimes(1);
      expect(tasks).toMatchObject([{ id: "wi-100", dependencies: [{ id: "wi-99", satisfied: true }] }]);
    } finally {
      vi.restoreAllMocks();
      await fs.rm(root, { recursive: true, force: true });
    }
  });
});
