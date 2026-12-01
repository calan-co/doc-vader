import { existsSync } from "node:fs";
import { open, readFile, realpath, unlink } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import yaml from "js-yaml";
import { TaskCommandError } from "../task/errors.js";
import { collectBacklogMarkdownFiles, loadSchemas, PACKAGE_ROOT } from "../work-management/frontmatter-lint.js";
import { renderTempljsTemplate } from "./render.js";

type CreateOptions = { template: string; root: string; payload: string; output: string };
const draft = { lifecycle: "draft", status: "draft", status_reason: "awaiting-approval" };

export async function createDocument({ template, root, payload, output }: CreateOptions) {
  if (!/^[a-z]+(?:-[a-z]+)*$/.test(template)) throw new Error("Invalid template name");
  const templatePath = path.join(PACKAGE_ROOT, ".dv/templates/reference/work-management", `${template}.md.tpl`);
  const source = await readFile(templatePath, "utf8");
  const { data: metadata } = matter(source);
  if (metadata.type !== template) throw new Error(`Unsupported creation template: ${template}`);

  root = await realpath(root);
  const input = await realpath(path.resolve(root, payload));
  if (!input.startsWith(root + path.sep)) throw new Error("Payload must be inside the project root");
  const request = JSON.parse(await readFile(input, "utf8"));
  const fixed = { ...metadata, ...(template === "work-item" ? draft : {}) };
  const frontmatter = { ...fixed, ...request.frontmatter };
  for (const [key, value] of Object.entries(fixed)) {
    if (frontmatter[key] !== value) throw new Error(`Creation requires ${key}: ${value}`);
  }
  const { workManagementAjv } = loadSchemas(PACKAGE_ROOT);
  for (const [ref, value] of [[metadata.$schema, frontmatter], [metadata.$content_schema, request.content]]) {
    const validate = workManagementAjv.getSchema(ref.replace(/^schemas|\.json$/g, ""));
    if (!validate || !validate(value)) throw new Error(`${ref}: ${workManagementAjv.errorsText(validate?.errors)}`);
  }
  // The Work Item template iterates notes; its schema also accepts one string.
  const content = request.content;
  const body = renderTempljsTemplate(source, template === "work-item" && typeof content.notes === "string"
    ? { ...content, notes: [content.notes] } : content);
  const markdown = `---\n${yaml.dump(frontmatter)}---\n\n${body}`;
  const dir = await realpath(path.dirname(path.resolve(root, output)));
  if (dir !== path.join(root, "backlog") || path.extname(output) !== ".md") {
    throw new Error("Output must be a Markdown file in the project's existing backlog directory");
  }
  const target = path.join(dir, path.basename(output));
  const result = { id: frontmatter.id, path: `backlog/${path.basename(target)}` };
  function collision(reason: "id" | "path", existing = result.path): never {
    throw new TaskCommandError("CREATE_COLLISION", `Existing ${reason}: ${existing}`, {
      reason, id: result.id, path: existing,
    });
  }
  if (existsSync(target)) collision("path");
  for (const file of collectBacklogMarkdownFiles(dir)) {
    const raw = await readFile(path.join(dir, file), "utf8");
    const header = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(raw);
    if (header && (yaml.load(header[1]) as { id?: unknown } | null)?.id === result.id) {
      collision("id", `backlog/${file}`);
    }
  }
  const handle = await open(target, "wx").catch(error => {
    if (error.code === "EEXIST") collision("path");
    throw error;
  });
  try {
    try { await handle.writeFile(markdown); } finally { await handle.close(); }
  } catch (error) {
    await unlink(target);
    throw error;
  }
  return result;
}
