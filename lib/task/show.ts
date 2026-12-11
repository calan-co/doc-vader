import { promises as fs } from "node:fs";
import path from "node:path";
import { resolveDefaultResourcePath } from "../resource-layout.js";
import { renderTempljsTemplate } from "../template/render.js";
import type { CanonicalTaskModel } from "./canonical.js";
import { loadCanonicalTask } from "./canonical.js";
import { omitRelationshipBodySections } from "./body-sections.js";
import { projectWorkGraph, type WorkGraphEdge } from "../work/projection.js";
import { canonicalizeWorkItemScopeRef } from "../work/scope-ref.js";

export interface TaskShowRelationship {
  type: "depends_on" | "belongs_to" | "implements";
  target: string;
}

export interface TaskShowRecordRelationship {
  type: "records";
  target: string;
}

export interface TaskShowModel extends CanonicalTaskModel {
  relationships?: TaskShowRelationship[];
  records?: TaskShowRecordRelationship[];
}

export interface LoadTaskShowOptions {
  rootDir?: string;
  backlogDir?: string;
  taskId: string;
}

export interface RenderTaskShowOptions {
  rootDir?: string;
  templatePath?: string;
  task: TaskShowModel;
}

const DEFAULT_BACKLOG_DIR = "backlog";
const HUMAN_TEMPLATE_PATH = "templates/reference/task/show.md.tpl";
type TaskShowRelationshipEdgeType = Exclude<TaskShowRelationship["type"], "depends_on">;

function resolveRoot(rootDir?: string): string {
  return path.resolve(rootDir ?? process.cwd());
}

function resolveFromRoot(rootDir: string, targetPath: string): string {
  return path.isAbsolute(targetPath) ? targetPath : path.join(rootDir, targetPath);
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : undefined;
}

function displayTarget(edge: WorkGraphEdge, fallback: string): string {
  const rawTarget = asString(edge.properties.rawTarget);
  if (rawTarget) {
    return rawTarget;
  }
  const subject = asString(edge.properties.subject);
  if (subject) {
    return subject;
  }
  return fallback;
}

function isFormalEdge(edge: WorkGraphEdge): boolean {
  return edge.authority === "formal";
}

function isTaskShowRelationshipEdgeType(
  type: WorkGraphEdge["type"],
): type is TaskShowRelationshipEdgeType {
  return type === "belongs_to" || type === "implements";
}

function stableUniqueByTypeAndTarget<T extends { type: string; target: string }>(
  values: T[],
): T[] {
  const unique = new Map<string, T>();
  for (const value of values) {
    unique.set(`${value.type}\u0000${value.target}`, value);
  }
  return [...unique.values()].sort(
    (left, right) =>
      left.type.localeCompare(right.type) || left.target.localeCompare(right.target),
  );
}

export async function loadTaskShowModel(
  options: LoadTaskShowOptions,
): Promise<TaskShowModel> {
  const rootDir = resolveRoot(options.rootDir);
  const task = await loadCanonicalTask(options);
  const projection = await projectWorkGraph({
    rootDir,
    workspaceDirs: [options.backlogDir ?? DEFAULT_BACKLOG_DIR, "docs"],
  });
  const workItemNodeId = canonicalizeWorkItemScopeRef(task.id);
  const scopeNodeId = `scope:${workItemNodeId}`;

  const formalOutgoingEdges = projection.getOutgoingEdges(workItemNodeId).filter(isFormalEdge);
  const formalWorkItemIncomingEdges = projection
    .getIncomingEdges(workItemNodeId)
    .filter(isFormalEdge);
  const formalScopeIncomingEdges = projection
    .getIncomingEdges(scopeNodeId)
    .filter(isFormalEdge);

  const dependencies = stableUniqueByTypeAndTarget(
    formalOutgoingEdges
      .filter((edge) => edge.type === "depends_on")
      .map((edge) => ({
        type: "depends_on" as const,
        target: displayTarget(edge, edge.to),
      })),
  );
  const relationships = stableUniqueByTypeAndTarget(
    formalOutgoingEdges
      .filter(
        (
          edge,
        ): edge is WorkGraphEdge & {
          type: TaskShowRelationshipEdgeType;
        } => isTaskShowRelationshipEdgeType(edge.type),
      )
      .map((edge) => ({
        type: edge.type,
        target: displayTarget(edge, edge.to),
      })),
  );
  const records = stableUniqueByTypeAndTarget(
    formalWorkItemIncomingEdges
      .filter((edge) => edge.type === "records")
      .map((edge) => ({
        type: "records" as const,
        target: displayTarget(edge, edge.from),
      })),
  );
  return {
    ...task,
    dependencies,
    ...(relationships.length > 0 ? { relationships } : {}),
    ...(records.length > 0 ? { records } : {}),
  };
}

export async function renderHumanTaskShow(
  options: RenderTaskShowOptions,
): Promise<string> {
  const rootDir = resolveRoot(options.rootDir);
  const templatePath = options.templatePath
    ? resolveFromRoot(rootDir, options.templatePath)
    : await resolveDefaultResourcePath(rootDir, HUMAN_TEMPLATE_PATH);
  return renderTempljsTemplate(await fs.readFile(templatePath, "utf8"), {
    ...options.task,
    task: options.task,
    body: {
      ...options.task.body,
      sections: omitRelationshipBodySections(options.task.body.sections),
    },
  });
}
