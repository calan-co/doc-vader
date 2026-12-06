import path from "node:path";
import {
  authoredDependencyRefs,
  projectedDocumentIdentity,
  projectWorkGraph,
  type WorkGraphProjection,
} from "../work/projection.js";
import { stripWikiLink } from "../work/wiki-link.js";
import type { WorkItemGovernanceDependency } from "../work-management/kernel.js";

/** Read authored dependencies from one workspace projection, including refs with no edge. */
export function createDependencyReader(rootDir: string, backlogDir: string, existingGraph?: WorkGraphProjection) {
  let graph: Promise<WorkGraphProjection> | WorkGraphProjection | undefined = existingGraph;
  const backlog = path.relative(rootDir, path.resolve(rootDir, backlogDir)).split(path.sep).join("/");
  const prefix = backlog ? `${backlog}/` : "";
  return async (frontmatter: Record<string, unknown>, body: string): Promise<WorkItemGovernanceDependency[]> => {
    const refs = authoredDependencyRefs(frontmatter, body);
    if (!refs.length) return [];
    const source = projectedDocumentIdentity(frontmatter);
    const projection = await (graph ??= projectWorkGraph({
      rootDir, workspaceDirs: [...new Set([backlogDir, "docs"])],
    }));
    const endpoints = new Map((source ? projection.getOutgoingEdges(source.nodeId) : [])
      .filter(edge => edge.authority === "formal" && edge.type === "depends_on")
      .map(edge => [edge.properties.rawTarget, edge.to]));
    const seen = new Set<string>();
    const facts: WorkItemGovernanceDependency[] = [];
    for (const ref of refs) {
      const endpoint = endpoints.get(ref);
      const node = endpoint ? projection.findNode(endpoint) : undefined;
      if (!node || node.type !== "work-item") {
        const stripped = stripWikiLink(ref);
        const numeric = stripped.match(/^(?:wi-)?(\d+)/)?.[1];
        facts.push({ ref, id: numeric ? `wi-${numeric}` : stripped, stateKnown: false, satisfied: false });
        continue;
      }
      if (seen.has(node.id)) continue;
      seen.add(node.id);
      const filePath = node.source.filePath;
      if (filePath?.startsWith(prefix)) {
        const relative = filePath.slice(prefix.length);
        if (/^(archive|audit|records)\//.test(relative) || (!prefix && /^backlog\/(archive|audit|records)\//.test(relative))) continue;
      }
      const { frontmatterId, status, lifecycle } = node.properties;
      facts.push({
        ref,
        id: typeof frontmatterId === "string" ? frontmatterId : node.id,
        filePath,
        ...(typeof status === "string" ? { status } : {}),
        ...(typeof lifecycle === "string" ? { lifecycle } : {}),
        stateKnown: Boolean(status),
        satisfied: status === "completed" || status === "closed" || lifecycle === "inactive",
      });
    }
    return facts;
  };
}
