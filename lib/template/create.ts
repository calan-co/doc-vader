import { existsSync } from "node:fs";
import { open, readFile, realpath, unlink } from "node:fs/promises";
import path from "node:path";
import { ValidationError } from "ajv";
import yaml from "js-yaml";
import { TaskCommandError } from "../task/errors.js";
import { selectedSchemaRegistry, PACKAGE_ROOT } from "../work-management/frontmatter-lint.js";
import { collectMarkdownFiles, DEFAULT_WORKSPACE_DIRS, parseDocumentFrontmatter, projectedDocumentIdentity } from "../work/projection.js";
import { renderTempljsTemplate } from "./render.js";

type CreateOptions = { template: string; root: string; payload: string; output: string };
const draft = { lifecycle: "draft", status: "draft", status_reason: "awaiting-approval" };

function documentIdentity(data: Record<string, unknown>) {
  // Legacy documents may have a Work Item ID without a projectable type.
  return projectedDocumentIdentity(data)?.nodeId
    ?? projectedDocumentIdentity({ type: "work-item", id: data.id })?.nodeId
    ?? data.id;
}

export async function createDocument({ template, root, payload, output }: CreateOptions) {
  if (!/^[a-z]+(?:-[a-z]+)*$/.test(template)) throw new Error("Invalid template name");
  const templatePath = path.join(PACKAGE_ROOT, ".dv/templates/reference/work-management", `${template}.md.tpl`);
  const source = await readFile(templatePath, "utf8");
  const { data: metadata } = parseDocumentFrontmatter(source, true);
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
  const registry = selectedSchemaRegistry(root, [metadata.$schema, metadata.$content_schema]);
  for (const [ref, value] of [[metadata.$schema, frontmatter], [metadata.$content_schema, request.content]]) {
    const validate = await registry.compileSelected(ref);
    let errors;
    try {
      const result = validate(value);
      if (result !== false) {
        await result; // Async validators resolve to the input or reject with ValidationError.
        continue;
      }
      errors = validate.errors;
    } catch (error) {
      if (!(error instanceof ValidationError)) throw error;
      errors = error.errors as typeof validate.errors;
    }
    throw new Error(`${ref}: ${registry.errorsText(errors)}`);
  }
  const id = projectedDocumentIdentity(frontmatter)?.nodeId;
  if (!id || id.endsWith(":")) throw new Error("Creation requires a nonempty canonical frontmatter.id");
  // The Work Item template iterates notes; its schema also accepts one string.
  const content = request.content;
  const body = renderTempljsTemplate(source, template === "work-item" && typeof content.notes === "string"
    ? { ...content, notes: [content.notes] } : content);
  const markdown = `---\n${yaml.dump(frontmatter, { forceQuotes: true })}---\n\n${body}`;
  if (output.endsWith("/") || output.endsWith(path.sep)) throw new Error("Output must not end in a path separator");
  const dir = await realpath(path.dirname(path.resolve(root, output)));
  if (dir !== path.join(root, "backlog") || path.extname(output) !== ".md" || path.basename(output).startsWith(".")) {
    throw new Error("Output must be a non-hidden Markdown file in the project's existing backlog directory");
  }
  const target = path.join(dir, path.basename(output));
  const result = { id: frontmatter.id, path: `backlog/${path.basename(target)}` };
  function collision(reason: "id" | "path", existing = result.path): never {
    throw new TaskCommandError("CREATE_COLLISION", `Existing ${reason}: ${existing}`, {
      reason, id: result.id, path: existing,
    });
  }
  if (existsSync(target)) collision("path");
  for (const name of DEFAULT_WORKSPACE_DIRS) {
    const workspace = path.join(root, name);
    if (!existsSync(workspace)) continue;
    if (await realpath(workspace) !== workspace) throw new Error(`Unexpected symlink: ${name}`);
    for (const file of await collectMarkdownFiles(workspace)) {
      const relative = path.relative(root, file).split(path.sep).join("/");
      if (relative.startsWith("backlog/audit/")) continue;
      const { data } = parseDocumentFrontmatter(await readFile(file, "utf8"));
      if (data && (data.id === result.id || documentIdentity(data) === id)) {
        collision("id", relative);
      }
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
