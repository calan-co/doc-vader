import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { TaskCommandError } from '../task/errors.js';
import { collectMarkdownFiles, DEFAULT_WORKSPACE_DIRS, parseDocumentFrontmatter, projectedDocumentIdentity } from './projection.js';
import { canonicalizeWorkItemScopeRef } from './scope-ref.js';

// Count aliases even on mistyped documents; never choose a winner among collisions.
export function matchesItemIdentity(documentId: unknown, normalizedId: string) {
  return projectedDocumentIdentity({ type: 'work-item', id: documentId })?.nodeId === normalizedId;
}

export async function resolveCanonicalItem(root: string, workId: string) {
  root = await realpath(root);
  const id = canonicalizeWorkItemScopeRef(workId);
  const matches: string[] = [];
  let canonical: string | undefined;
  for (const name of DEFAULT_WORKSPACE_DIRS) {
    const dir = path.join(root, name);
    const actual = await realpath(dir).catch(error => { if (error.code !== 'ENOENT') throw error; });
    if (!actual) continue;
    if (actual !== dir) throw new Error(`Unexpected symlink: ${name}`);
    for (const file of await collectMarkdownFiles(dir)) {
      if (file.startsWith(path.join(root, 'backlog', 'audit') + path.sep)) continue;
      const { data } = parseDocumentFrontmatter(await readFile(file, 'utf8'));
      if (!matchesItemIdentity(data.id, id)) continue;
      matches.push(file);
      if (data.type === 'work-item' && data.lifecycle !== 'archived' && path.dirname(file) === path.join(root, 'backlog')) canonical = file;
    }
  }
  if (matches.length !== 1 || !canonical) {
    throw new TaskCommandError('WORK_SET_TARGET', 'Expected one canonical non-archived Work Item in backlog.', { id, matches: matches.map(file => path.relative(root, file)) });
  }
  return canonical;
}
