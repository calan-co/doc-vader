import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import {
  dirname,
  isAbsolute,
  join,
  extname,
  normalize,
  relative,
  resolve,
  sep,
} from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { remark } from "remark";
import { visitParents } from "unist-util-visit-parents";
import type { RootContent, ListItem } from "mdast";
import { parseDocumentFrontmatter } from "../work/projection.js";
import { pinnedBlob, supportedDiffPaths, verifiedPolicyBlobs } from "../work/pull-request-scope.js";
import { canonicalizeWorkItemScopeRef } from "../work/scope-ref.js";
import yaml from "js-yaml";
import { Ajv as LegacyAjv } from "ajv";
import type { ValidateFunction } from "ajv";
import { Ajv2020 } from "ajv/dist/2020.js";
import { normalizeId } from "ajv/dist/compile/resolve.js";
import * as formatsPluginModule from "ajv-formats";
import type { FormatsPlugin } from "ajv-formats";
import { fileURLToPath } from "node:url";
import { evaluateTransition as evaluateTransitionCore } from "./state-transition-evaluator.js";
import {
  compileTransitionProfile,
  resolveStateVector,
  type CompiledTransitionProfile,
  type WorkflowAction,
} from "./transition-profile.js";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));

function findPackageRoot(startDir: string): string {
  let current = startDir;
  while (current !== dirname(current)) {
    if (
      existsSync(join(current, "package.json")) &&
      existsSync(join(current, "schemas"))
    ) {
      return current;
    }

    current = dirname(current);
  }

  return resolve(startDir, "..", "..");
}

export const PACKAGE_ROOT = findPackageRoot(SCRIPT_DIR);
const SCHEMAS_ROOT = join(PACKAGE_ROOT, "schemas");
const SCHEMA_DIR = join(SCHEMAS_ROOT, "frontmatter");
const WORK_MANAGEMENT_SCHEMA_DIR = join(SCHEMAS_ROOT, "work-management");

interface SchemaMap {
  byType: Record<string, string>;
  support: {
    base: string;
    statusTransitionPayload: string;
  };
}

interface WorkItemRef {
  status: string;
  file: string;
  id: string;
  title: string;
}

type Severity = "error" | "warn" | "info";

interface FrontmatterDiagnostic {
  code: string;
  path: string;
  message: string;
  severity: Severity;
  semantic?: boolean;
}

interface StrictSeverityResult {
  severity: Severity;
  masked: boolean;
}

interface ConsumerSeverityConfig {
  roots?: {
    backlog?: string;
    archive?: string;
  };
  automation?: {
    prePushValidation?: {
      severity?: Record<string, string>;
    };
  };
}

interface AjvLike {
  getSchema: (keyRef: string) => ValidateFunction<unknown> | undefined;
  compile: (schema: Record<string, unknown>) => ValidateFunction<unknown>;
}

const addFormats = formatsPluginModule.default as unknown as FormatsPlugin;

function normalizeSeverity(value: unknown): Severity | null {
  return value === "error" || value === "warn" || value === "info"
    ? value
    : null;
}

function resolveConfiguredSeverity(
  diagnostic: FrontmatterDiagnostic,
  consumerConfig: ConsumerSeverityConfig,
): Severity | null {
  const severities = consumerConfig.automation?.prePushValidation?.severity;
  if (!severities) {
    return null;
  }

  const byCode = normalizeSeverity(severities[diagnostic.code]);
  if (byCode) {
    return byCode;
  }

  if (diagnostic.semantic) {
    const byCategory = normalizeSeverity(severities.semantic);
    if (byCategory) {
      return byCategory;
    }
  }

  return null;
}

export function applyStrictSeverity(
  diagnostic: FrontmatterDiagnostic,
  strictMode: boolean,
  consumerConfig: ConsumerSeverityConfig,
): StrictSeverityResult {
  const configuredSeverity = resolveConfiguredSeverity(
    diagnostic,
    consumerConfig,
  );

  if (diagnostic.severity === "error") {
    return { severity: "error", masked: false };
  }

  const effectiveSeverity = configuredSeverity ?? diagnostic.severity;

  if (
    strictMode &&
    diagnostic.semantic === true &&
    diagnostic.severity === "warn"
  ) {
    if (configuredSeverity === "warn" || configuredSeverity === "info") {
      return { severity: effectiveSeverity, masked: true };
    }

    return { severity: "error", masked: false };
  }

  return { severity: effectiveSeverity, masked: false };
}

type TransitionContractLike = Parameters<typeof evaluateTransitionCore>[2];

let cachedDefaultTransitionProfile: CompiledTransitionProfile | undefined;

function isTransitionContractLike(
  contract: unknown,
): contract is TransitionContractLike {
  return (
    !!contract &&
    typeof contract === "object" &&
    Array.isArray((contract as { precedence?: unknown }).precedence) &&
    Array.isArray((contract as { rules?: unknown }).rules)
  );
}

function getDefaultTransitionProfile(): CompiledTransitionProfile {
  if (!cachedDefaultTransitionProfile) {
    cachedDefaultTransitionProfile = loadSchemas().transitionProfile;
  }

  return cachedDefaultTransitionProfile;
}

function normalizeDefaultTransitionInput(
  value: Parameters<typeof evaluateTransitionCore>[0],
): Parameters<typeof evaluateTransitionCore>[0] {
  if (!value || typeof value !== "object") {
    return value;
  }

  const snapshot = { ...(value as Record<string, unknown>) };
  if (
    typeof snapshot.reason === "string" &&
    snapshot.status_reason === undefined
  ) {
    snapshot.status_reason = snapshot.reason;
  }

  return snapshot as Parameters<typeof evaluateTransitionCore>[0];
}

export interface WorkActionPolicyReport {
  actions: readonly WorkflowAction[];
  integrity: {
    valid: boolean;
    issues: string[];
  };
}

export function inspectWorkActionPolicy(): WorkActionPolicyReport {
  try {
    const profile = getDefaultTransitionProfile();
    return {
      actions: profile.actions,
      integrity: { valid: true, issues: [] },
    };
  } catch (error) {
    return {
      actions: [],
      integrity: {
        valid: false,
        issues: [error instanceof Error ? error.message : String(error)],
      },
    };
  }
}

export function evaluateTransition(
  previous: Parameters<typeof evaluateTransitionCore>[0],
  current: Parameters<typeof evaluateTransitionCore>[1],
  contract?: unknown,
): ReturnType<typeof evaluateTransitionCore> {
  if (!isTransitionContractLike(contract)) {
    const profile = getDefaultTransitionProfile();
    return evaluateTransitionCore(
      resolveStateVector(profile, normalizeDefaultTransitionInput(previous)),
      resolveStateVector(profile, normalizeDefaultTransitionInput(current)),
      profile.transitions,
    );
  }

  return evaluateTransitionCore(previous, current, contract);
}

/**
 * Parse YAML frontmatter from markdown file
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseFrontmatter(content: string): Record<string, any> {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) {
    throw new Error("No YAML frontmatter found");
  }

  return (yaml.load(match[1]) ?? {}) as Record<string, unknown>;
}

function parseJsonFile<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, "utf-8")) as T;
}

function isWithinPath(child: string, parent: string): boolean {
  const relativePath = relative(resolve(parent), resolve(child));
  return (
    relativePath === "" ||
    (!relativePath.startsWith("..") && !isAbsolute(relativePath))
  );
}

function loadConsumerSeverityConfig(): ConsumerSeverityConfig {
  const consumerConfigPath = join(
    process.cwd(),
    ".doc-vader",
    "backlog-consumer.json",
  );
  if (!existsSync(consumerConfigPath)) {
    return {};
  }

  try {
    return parseJsonFile<ConsumerSeverityConfig>(consumerConfigPath);
  } catch (error) {
    throw new Error(
      `Failed to parse consumer severity config at '${consumerConfigPath}': ${
        (error as Error).message
      }`,
      { cause: error },
    );
  }
}

function shouldSkipArchiveValidation(
  file: string,
  backlogDir: string,
  archiveDir: string,
  consumerConfig: ConsumerSeverityConfig,
): boolean {
  const archiveSeverity =
    consumerConfig.automation?.prePushValidation?.severity?.archive;
  return (
    archiveSeverity === "none" &&
    isWithinPath(join(backlogDir, file), archiveDir)
  );
}

function parseCliArgs(argv: string[]): { strict: boolean; fileArgs: string[] } {
  const fileArgs: string[] = [];
  let strict = false;

  for (const arg of argv) {
    if (arg === "--strict") {
      strict = true;
      continue;
    }

    fileArgs.push(arg);
  }

  return { strict, fileArgs };
}

function resolveSchemaPath(schemaPath: string): string {
  const normalized = schemaPath.replace(/^\.\/+/, "");
  if (/^https?:\/\//i.test(normalized)) {
    const pathname = new URL(normalized).pathname;
    const schemaIndex = pathname.indexOf("/schemas/");
    const schemaRelative = schemaIndex >= 0 ? pathname.slice(schemaIndex + "/schemas/".length) : pathname.replace(/^\/+/, "");
    const localPath = join(SCHEMAS_ROOT, schemaRelative);
    return localPath.endsWith(".json") ? localPath : `${localPath}.json`;
  }

  const schemaRelative = normalized.replace(/^schemas\//, "");
  const workspaceCandidate = join(process.cwd(), normalized);
  if (existsSync(workspaceCandidate)) {
    return workspaceCandidate;
  }

  if (!workspaceCandidate.endsWith(".json") && existsSync(`${workspaceCandidate}.json`)) {
    return `${workspaceCandidate}.json`;
  }

  const rootCandidate = join(SCHEMAS_ROOT, schemaRelative);
  if (existsSync(rootCandidate)) {
    return rootCandidate;
  }

  if (!rootCandidate.endsWith(".json") && existsSync(`${rootCandidate}.json`)) {
    return `${rootCandidate}.json`;
  }

  const fallback = join(SCHEMA_DIR, schemaRelative);
  return fallback.endsWith(".json") ? fallback : `${fallback}.json`;
}

function lstatSchemaIfPresent(path: string) {
  try {
    return lstatSync(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return undefined;
  }
}

function assertSchemaDirectoryIfPresent(dir: string): void {
  const entry = lstatSchemaIfPresent(dir);
  if (entry?.isSymbolicLink()) throw new Error(`Unsafe schema symlink: ${dir}`);
  if (entry && !entry.isDirectory()) throw new Error(`Schema path is not a directory: ${dir}`);
}

function collectSchemaFiles(dirPath: string, overrideDir?: string): string[] {
  if (overrideDir) assertSchemaDirectoryIfPresent(overrideDir);
  const files: string[] = [];
  if (!existsSync(dirPath)) {
    return files;
  }

  for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = join(dirPath, entry.name);
    if (entry.isSymbolicLink()) {
      // Bundled latest.json aliases point to sibling versions, not overrides.
      if (entry.name === "latest.json" && dirname(realpathSync(fullPath)) === dirPath) continue;
      throw new Error(`Unsafe schema symlink: ${fullPath}`);
    }
    if (entry.name.toLowerCase().endsWith(".json")) {
      if (!entry.isFile()) throw new Error(`Schema is not a regular file: ${fullPath}`);
      files.push(fullPath);
    } else if (entry.isDirectory()) {
      files.push(...collectSchemaFiles(fullPath, overrideDir && join(overrideDir, entry.name)));
    }
  }

  return files;
}

function collectSchemaFilesWithWorkspaceOverrides(
  workspaceDir: string,
  packagedDir: string,
): string[] {
  const files = new Map<string, string>();
  for (const filePath of collectSchemaFiles(packagedDir, workspaceDir)) {
    // Let the filesystem resolve the declared spelling; a directory listing may use different case.
    const override = join(workspaceDir, relative(packagedDir, filePath));
    const entry = lstatSchemaIfPresent(override);
    if (entry?.isSymbolicLink()) throw new Error(`Unsafe schema symlink: ${override}`);
    if (entry && !entry.isFile()) throw new Error(`Schema is not a regular file: ${override}`);
    const selected = entry ? override : filePath;
    files.set(realpathSync.native(selected), selected);
  }
  for (const filePath of collectSchemaFiles(workspaceDir)) {
    const key = realpathSync.native(filePath);
    if (!files.has(key)) files.set(key, filePath);
  }
  return [...files.values()];
}

function extractCanonicalRelationshipDependencies(content: string): string[] {
  const sectionMatch = content.match(
    /^## Relationships\s*\n([\s\S]*?)(?=^##\s|$)/m,
  );
  if (!sectionMatch) {
    return [];
  }

  const refs: string[] = [];
  const wikilinkRegex = /\[\[([^\]]+)\]\]/g;

  for (const match of sectionMatch[1].matchAll(wikilinkRegex)) {
    const canonicalRef = match[1].split("|", 1)[0].trim();
    if (canonicalRef) {
      refs.push(canonicalRef);
    }
  }

  return refs;
}

function extractWikilinkTarget(reference: string): string | null {
  const match = reference.match(/^\[\[([^\]]+)\]\]$/);
  if (!match) {
    return null;
  }

  const target = match[1].split("|", 1)[0].trim();
  return target.length > 0 ? target : null;
}

/**
 * Return unchecked checklist item labels from a named second-level markdown section.
 */
function extractUncheckedChecklistItemsFromSection(
  content: string,
  heading: string,
): string[] {
  const escapedHeading = heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const sectionRegex = new RegExp(
    `(?:^|\\n)##\\s+${escapedHeading}(?:\\b[^\\n]*)?\\s*\\n([\\s\\S]*?)(?=\\n##\\s|$)`,
  );
  const sectionMatch = content.match(sectionRegex);
  if (!sectionMatch) {
    return [];
  }

  const sectionBody = sectionMatch[1];
  const uncheckedItems: string[] = [];
  const uncheckedRegex = /^\s*-\s*\[\s\]\s+(.*)$/gm;
  for (const match of sectionBody.matchAll(uncheckedRegex)) {
    const item = match[1]?.trim();
    if (item) {
      uncheckedItems.push(item);
    }
  }

  return uncheckedItems;
}

export function collectBacklogMarkdownFiles(
  dirPath: string,
  relativePrefix = "",
): string[] {
  const files: string[] = [];

  for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = join(dirPath, entry.name);
    const relativePath = relativePrefix
      ? `${relativePrefix}/${entry.name}`
      : entry.name;

    if (entry.isDirectory()) {
      files.push(...collectBacklogMarkdownFiles(fullPath, relativePath));
      continue;
    }

    if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(toPosixPath(relativePath));
    }
  }

  return files.sort();
}

function discoverSchemaFiles(workspaceRoot: string): string[] {
  const root = join(workspaceRoot, "schemas");
  assertSchemaDirectoryIfPresent(root);
  return [
    ...collectSchemaFilesWithWorkspaceOverrides(join(root, "frontmatter"), SCHEMA_DIR),
    ...collectSchemaFilesWithWorkspaceOverrides(join(root, "work-management"), WORK_MANAGEMENT_SCHEMA_DIR),
  ].sort();
}

function schemaPathKey(file: string, workspaceRoot: string): string {
  const root = isWithinPath(file, join(workspaceRoot, "schemas")) ? workspaceRoot : PACKAGE_ROOT;
  return toPosixPath(relative(root, file));
}

// Walk schema-valued keywords only: IDs inside examples, defaults or const are data.
function indexSchemaResources(
  node: unknown, base: string, resolveId: (base: string, id: string) => string, record: (id: string) => void, root = true,
) {
  if (!node || typeof node !== "object" || Array.isArray(node)) return;
  const schema = node as Record<string, unknown>;
  if (typeof schema.$id === "string") {
    base = normalizeId(root ? schema.$id : resolveId(base, schema.$id));
    record(base);
  }
  const visit = (child: unknown) => indexSchemaResources(child, base, resolveId, record, false);
  for (const [key, value] of Object.entries(schema)) {
    switch (key) {
      case "$defs": case "definitions": case "properties": case "patternProperties": case "dependentSchemas": case "dependencies":
        if (value && typeof value === "object") Object.values(value).forEach(visit);
        break;
      case "allOf": case "oneOf": case "anyOf": case "prefixItems": case "items":
        if (Array.isArray(value)) value.forEach(visit); else visit(value);
        break;
      case "not": case "if": case "then": case "else": case "contains": case "additionalProperties": case "propertyNames":
      case "unevaluatedProperties": case "unevaluatedItems": case "additionalItems": case "contentSchema":
        visit(value);
    }
  }
}

// Creation has no need for the lint registry or its transition profile. Register the
// template's exact roots, then let Ajv request their transitive dependencies locally.
export function selectedSchemaRegistry(workspaceRoot: string, refs: string[]) {
  const paths = new Map(discoverSchemaFiles(workspaceRoot).map(file => [schemaPathKey(file, workspaceRoot), file]));
  const byPackageId = new Map<string, string>();
  const byProjectId = new Map<string, string[]>();
  function projectDependency(ref: string): string | undefined {
    const matches = byProjectId.get(ref) ?? [];
    if (matches.length > 1) throw new Error(`Ambiguous referenced schema ${ref}: ${matches.join(", ")}`);
    return matches[0];
  }
  const ajv = new Ajv2020({ strict: false, allErrors: true, loadSchema: async uri => {
    const ref = normalizeId(uri);
    const projectFile = projectDependency(ref);
    const file = paths.get(ref) ?? byPackageId.get(ref) ?? projectFile;
    if (!file) throw new Error(`Missing referenced schema: ${ref}`);
    const schema = readResource(file, schemaPathKey(file, workspaceRoot));
    if (!paths.has(ref) && (typeof schema.$id !== "string" || normalizeId(schema.$id) !== ref)) {
      // Ajv needs the containing document to resolve an embedded resource's own relative references.
      if (file !== projectFile) throw new Error(`Expected referenced schema ${ref} at ${file}`);
      ajv.addSchema(schema, schemaPathKey(file, workspaceRoot));
      if (!ajv.refs[ref]) throw new Error(`Expected referenced schema ${ref} at ${file}`);
    }
    return schema;
  } });
  const resolver = ajv.opts.uriResolver;
  function readResource(file: string, retrievalPath: string): Record<string, unknown> {
    const schema = parseJsonFile<Record<string, unknown>>(file);
    // Ajv uses a root $id verbatim. Give both Ajv and the index the root ID resolved
    // against its file, so nested IDs and references inherit the same base.
    if (typeof schema?.$id === "string") schema.$id = normalizeId(resolver.resolve(retrievalPath, schema.$id));
    return schema;
  }
  for (const [key, selected] of paths) {
    if (isWithinPath(selected, join(workspaceRoot, "schemas"))) {
      try {
        indexSchemaResources(readResource(selected, key), key, resolver.resolve, id => {
          byProjectId.set(id, [...(byProjectId.get(id) ?? []), selected]);
        });
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error; // Malformed JSON cannot declare an ID.
      }
    }
    const packaged = join(PACKAGE_ROOT, key);
    if (!existsSync(packaged)) continue;
    const id = readResource(packaged, key).$id;
    if (typeof id === "string") byPackageId.set(id, selected);
  }
  // Only a compiled $ref looks up a resource by ID. Registering an $id or selecting
  // a template root by path is not such a lookup, even when the strings coincide.
  const refKeyword = ajv.getKeyword("$ref");
  if (typeof refKeyword !== "object" || !("code" in refKeyword)) throw new Error("Missing Ajv $ref keyword");
  ajv.removeKeyword("$ref").addKeyword({ ...refKeyword, code(context) {
    const ref: string = context.schema;
    if (ref && !ref.startsWith("#")) projectDependency(resolver.resolve(context.it.baseId, ref).split("#", 1)[0]);
    refKeyword.code(context);
  } });
  addFormats(ajv);
  const selected = new Map(refs.map(ref => {
    const file = paths.get(ref);
    if (!file) throw new Error(`Missing declared schema: ${ref}`);
    const schema = readResource(file, ref);
    ajv.addSchema(schema, ref);
    return [ref, schema] as const;
  }));
  return {
    compileSelected(ref: string) {
      const schema = selected.get(ref);
      if (!schema) throw new Error(`Missing declared schema: ${ref}`);
      return ajv.compileAsync(schema);
    },
    errorsText: ajv.errorsText.bind(ajv),
  };
}

/** Compile claim-backed completion policy without parsing any workspace file by path. */
export function compilePinnedTransitionProfile(workspaceRoot: string, pinned: ReadonlyMap<string, Buffer>) {
  const workspaceSchemas = join(workspaceRoot, 'schemas');
  assertSchemaDirectoryIfPresent(workspaceSchemas);
  const workspaceDir = join(workspaceSchemas, 'work-management');
  const files = collectSchemaFilesWithWorkspaceOverrides(workspaceDir, WORK_MANAGEMENT_SCHEMA_DIR);
  const documents = new Map<string, Record<string, unknown>>();
  const seen = new Set<string>();
  for (const file of files) {
    const workspace = file.startsWith(workspaceDir + sep);
    const name = toPosixPath(relative(workspace ? workspaceDir : WORK_MANAGEMENT_SCHEMA_DIR, file));
    const key = `schemas/work-management/${name}`;
    if (workspace) {
      const bytes = pinned.get(key);
      if (!bytes) throw new Error(`Workspace policy input is not pinned: ${key}`);
      seen.add(key);
      documents.set(name, JSON.parse(bytes.toString('utf8')));
    } else {
      if (!file.startsWith(WORK_MANAGEMENT_SCHEMA_DIR + sep) || pinned.has(key)) throw new Error(`Not a bundled policy fallback: ${key}`);
      documents.set(name, parseJsonFile(file));
    }
  }
  if (seen.size !== pinned.size) throw new Error('Workspace policy inventory differs from the pinned head');
  const profile = documents.get('workflows/default/transition-profile.json');
  const shape = documents.get('support/transition-profile.schema.json');
  if (!profile || !shape) throw new Error('Missing transition profile or shape schema');
  return compileTransitionProfile(profile, shape, [...documents.values()]);
}

/**
 * Load and compile JSON schemas with Ajv
 */
export function loadSchemas(workspaceRoot = process.cwd()) {
  const ajv = new LegacyAjv({
    schemas: [],
    strict: false,
    allErrors: true,
    verbose: true,
    validateSchema: false, // Skip meta-schema validation (we trust our schemas)
  });

  const workManagementAjv = new Ajv2020({
    schemas: [],
    strict: false,
    allErrors: true,
    verbose: true,
    validateSchema: false,
  });

  addFormats(ajv);
  addFormats(workManagementAjv);

  const schemaMapPath = join(SCHEMA_DIR, "schema-map.json");
  const schemaMap = parseJsonFile<SchemaMap>(schemaMapPath);
  const supportedTypes = Object.keys(schemaMap.byType).sort();
  const workspaceSchemaRoot = join(workspaceRoot, "schemas");
  const workspaceWorkManagementSchemaDir = join(
    workspaceSchemaRoot,
    "work-management",
  );
  const schemaFiles = discoverSchemaFiles(workspaceRoot);
  const workManagementSchemas: Record<string, unknown>[] = [];

  for (const schemaFile of schemaFiles) {
    const relativePath = toPosixPath(relative(SCHEMA_DIR, schemaFile));
    if (
      relativePath === "schema-map.json" ||
      relativePath.endsWith("/latest.json") ||
      relativePath.startsWith("by-type/")
    ) {
      continue;
    }

    const schema = parseJsonFile<Record<string, unknown>>(schemaFile);
    const ref = schemaPathKey(schemaFile, workspaceRoot);
    // Register the selected file by path. Ajv resolves $refs at compile time and rejects ambiguous IDs.
    ajv.addSchema(schema, ref);
    workManagementAjv.addSchema(schema, ref);
    if (
      schemaFile.startsWith(WORK_MANAGEMENT_SCHEMA_DIR) ||
      schemaFile.startsWith(workspaceWorkManagementSchemaDir)
    ) {
      workManagementSchemas.push(schema);
    }
  }

  const workspaceTransitionProfilePath = join(
    workspaceWorkManagementSchemaDir,
    "workflows",
    "default",
    "transition-profile.json",
  );
  const workspaceTransitionProfileSchemaPath = join(
    workspaceWorkManagementSchemaDir,
    "support",
    "transition-profile.schema.json",
  );
  const transitionProfile = compileTransitionProfile(
    parseJsonFile<Record<string, unknown>>(
      existsSync(workspaceTransitionProfilePath)
        ? workspaceTransitionProfilePath
        : join(
            WORK_MANAGEMENT_SCHEMA_DIR,
            "workflows",
            "default",
            "transition-profile.json",
          ),
    ),
    parseJsonFile<Record<string, unknown>>(
      existsSync(workspaceTransitionProfileSchemaPath)
        ? workspaceTransitionProfileSchemaPath
        : join(
            WORK_MANAGEMENT_SCHEMA_DIR,
            "support",
            "transition-profile.schema.json",
          ),
    ),
    workManagementSchemas,
  );

  const validators = new Map<string, ValidateFunction<unknown>>();
  const schemaValidators = new Map<string, ValidateFunction<unknown>>();
  for (const type of supportedTypes) {
    if (type === "work-item") {
      const validator = workManagementAjv.getSchema(
        "/work-management/frontmatter/work-item",
      );
      if (!validator) {
        throw new Error("Missing authoritative work-item schema.");
      }
      validators.set(type, validator);
      continue;
    }

    const latestSchemaPath = join(SCHEMA_DIR, "by-type", type, "latest.json");
    if (!existsSync(latestSchemaPath)) {
      throw new Error(
        `Missing latest schema for type '${type}': ${latestSchemaPath}`,
      );
    }

    const schema = parseJsonFile<Record<string, unknown>>(latestSchemaPath);
    try {
      validators.set(type, ajv.compile(schema));
    } catch {
      // Legacy by-type schemas may contain authoring placeholders such as empty
      // enums. Explicit $schema paths still compile through the work-management
      // registry; keep deprecated fallback routing best-effort.
    }
  }

  return {
    ajv,
    workManagementAjv,
    validators,
    schemaValidators,
    transitionProfile,
    supportedTypes,
  };
}

function selectAjvForSchemaPath(
  schemaPath: string,
  ajv: AjvLike,
  workManagementAjv: AjvLike,
): AjvLike {
  return schemaPath.startsWith(WORK_MANAGEMENT_SCHEMA_DIR)
    ? workManagementAjv
    : ajv;
}

function resolveValidatorForFrontmatter(
  ajv: AjvLike,
  workManagementAjv: AjvLike,
  validators: Map<string, ValidateFunction<unknown>>,
  schemaValidators: Map<string, ValidateFunction<unknown>>,
  frontmatter: Record<string, unknown>,
): ValidateFunction<unknown> | undefined {
  const schemaRef =
    typeof frontmatter.$schema === "string" ? frontmatter.$schema : null;

  if (schemaRef) {
    const resolvedPath = resolveSchemaPath(schemaRef);
    if (existsSync(resolvedPath)) {
      const selectedAjv = selectAjvForSchemaPath(
        resolvedPath,
        ajv,
        workManagementAjv,
      );
      const cachedValidator = schemaValidators.get(resolvedPath);
      if (cachedValidator) {
        return cachedValidator;
      }

      const schema = parseJsonFile<Record<string, unknown>>(resolvedPath);
      const schemaId = typeof schema.$id === "string" ? schema.$id : null;
      if (schemaId) {
        const registeredValidator = selectedAjv.getSchema(schemaId);
        if (registeredValidator) {
          schemaValidators.set(resolvedPath, registeredValidator);
          return registeredValidator;
        }
      }

      const compiledValidator = selectedAjv.compile(schema);
      schemaValidators.set(resolvedPath, compiledValidator);
      return compiledValidator;
    }
  }

  const type = typeof frontmatter.type === "string" ? frontmatter.type : null;
  return type ? validators.get(type) : undefined;
}

let cachedComparisonRef: string | null | undefined;
let cachedChangedBacklogFiles: Set<string> | undefined;

function runGitForRef(args: string[]): string | null {
  const result = spawnSync("git", args, {
    cwd: process.cwd(),
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "ignore"],
  });

  if (result.status !== 0 || !result.stdout) {
    return null;
  }

  const output = result.stdout.trim();
  return output.length > 0 ? output : null;
}

function resolveComparisonRef(): string | null {
  if (cachedComparisonRef !== undefined) {
    return cachedComparisonRef;
  }

  const explicitBaseRef =
    process.env.PR_BASE_SHA?.trim() ||
    process.env.GITHUB_BASE_SHA?.trim() ||
    null;
  if (explicitBaseRef) {
    const verified = runGitForRef([
      "rev-parse",
      "--verify",
      `${explicitBaseRef}^{commit}`,
    ]);
    if (verified) {
      cachedComparisonRef = verified;
      return cachedComparisonRef;
    }
  }

  const baseBranch = process.env.GITHUB_BASE_REF?.trim();
  if (baseBranch) {
    const mergeBase = runGitForRef([
      "merge-base",
      "HEAD",
      `origin/${baseBranch}`,
    ]);
    if (mergeBase) {
      cachedComparisonRef = mergeBase;
      return cachedComparisonRef;
    }
  }

  const previousHead = runGitForRef(["rev-parse", "--verify", "HEAD~1"]);
  cachedComparisonRef = previousHead;
  return cachedComparisonRef;
}

function hasBacklogFileChangedSinceComparison(file: string): boolean {
  const comparisonRef = resolveComparisonRef();
  if (!comparisonRef) {
    return false;
  }

  if (!cachedChangedBacklogFiles) {
    const changedOutput = runGitForRef([
      "diff",
      "--name-only",
      comparisonRef,
      "--",
      "backlog",
    ]);
    cachedChangedBacklogFiles = new Set(
      (changedOutput ?? "")
        .split("\n")
        .map((entry) => toPosixPath(entry.trim()))
        .filter(Boolean),
    );
  }

  return cachedChangedBacklogFiles.has(`backlog/${file}`);
}

/**
 * Get previous committed frontmatter from git for a backlog file.
 * Uses a stable baseline ref (PR base SHA, merge-base, or HEAD~1 fallback).
 * Returns null for new/untracked files or files without valid frontmatter.
 */
function getPreviousFrontmatterFromGit(
  file: string,
): Record<string, unknown> | null {
  const comparisonRef = resolveComparisonRef();
  if (!comparisonRef) {
    return null;
  }

  const gitPath = `${comparisonRef}:backlog/${file}`;
  const result = spawnSync("git", ["show", gitPath], {
    cwd: process.cwd(),
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "ignore"],
  });

  if (result.status !== 0 || !result.stdout) {
    return null;
  }

  try {
    return parseFrontmatter(result.stdout);
  } catch {
    return null;
  }
}

function isWorkManagementWorkItemSchema(
  frontmatter: Record<string, unknown>,
): boolean {
  return (
    frontmatter.$schema === "schemas/work-management/frontmatter/work-item.json"
  );
}

// Deprecated compatibility route. A Record must not excuse a malformed audit-location claim.
function legacyAuditEvidence(body: string, evidence: unknown): "valid" | "invalid" | "absent" {
  const location = "backlog/audit/auditing-backlog-report.json";
  let valid = false;
  const tree = remark().parse(body);
  const definitions = new Map<string,string>();
  visitParents(tree, 'definition', node => {
    if (!definitions.has(node.identifier)) definitions.set(node.identifier,node.url);
  });
  const pattern = /^- \d{4}-\d{2}-\d{2}: Closed as \w+ with evidence in backlog\/audit\/auditing-backlog-report\.json\.$/;
  const claim = /\bevidence\b|\bclosed as\b/i;
  function claimsValid(nodes: readonly (RootContent | ListItem)[], inherited: boolean, depth: number): boolean {
    let section: number | undefined, label = false;
    for (const node of nodes) {
      if (node.type === 'definition') continue; // Declarations are not claims or visible siblings.
      const introduced = label;
      label = false;
      if (node.type === 'listItem' && depth === 1 && node.position?.start.column === 1) {
        const visible = node.children.filter(child => child.type !== 'definition');
        if (visible.length === 1 && visible[0].type === 'paragraph' && visible[0].position) {
          const marker = body.slice(node.position.start.offset, node.children[0].position?.start.offset);
          const note = body.slice(visible[0].position.start.offset, visible[0].position.end.offset);
          if (pattern.test(marker + note)) { valid = true; continue; }
        }
      }
      if (node.type === 'list' || node.type === 'listItem' || node.type === 'blockquote') {
        if (!claimsValid(node.children, inherited || section !== undefined || introduced, depth + 1)) return false;
      } else if (node.type === 'paragraph' || node.type === 'heading') {
        let text = '', nonLinkText = '', audit = false;
        visitParents(node, (part, parents) => {
          if (part.type === 'text' || part.type === 'inlineCode') {
            text += part.value;
            if (!parents.some(p => p.type === 'link' || p.type === 'linkReference')) nonLinkText += part.value;
            return;
          }
          if (part === node || part.type === 'emphasis' || part.type === 'strong' || part.type === 'delete') return;
          nonLinkText += '\n'; // Links, images, breaks and other nodes separate literal path fragments.
          if (part.type === 'break') text += '\n';
          if (part.type === 'image' || part.type === 'imageReference') text += part.alt ?? '';
          if (part.type === 'link' || part.type === 'image') audit ||= part.url.includes(location);
          else if (part.type === 'linkReference' || part.type === 'imageReference') audit ||= definitions.get(part.identifier)?.includes(location) === true;
        });
        audit ||= nonLinkText.includes(location);
        if (node.type === 'heading') {
          if (section !== undefined && node.depth <= section) section = undefined;
          if (claim.test(text)) section ??= node.depth;
        }
        if (audit && (inherited || section !== undefined || (introduced && node.type !== 'heading') || claim.test(text))) return false;
        label = node.type === 'paragraph' && /^[\p{P}\s]*(?:completion\s+)?evidence[\p{P}\s]*$/iu.test(text);
      }
    }
    return true;
  }
  if (!claimsValid(tree.children, false, 0)) return 'invalid';
  if (valid) return 'valid';
  return Array.isArray(evidence) && evidence.some(ref => typeof ref === 'string' && ref.includes(location)) ? 'invalid' : 'absent';
}

function passingTestBody(body: string, id: string): boolean {
  let section: string | undefined, outcomes = 0, values = 0, pass = false, subject = false;
  for (const node of remark().parse(body).children) {
    if (node.type === 'heading') {
      const [label] = node.children;
      section = node.depth === 2 && node.children.length === 1 && label.type === 'text' ? label.value : undefined;
      if (section === 'Outcome') outcomes++;
    } else if (section === 'Outcome') {
      values++;
      pass = node.type === 'paragraph' && node.children.length === 1 && node.children[0].type === 'text' && node.children[0].value === 'pass';
    } else if (section === 'Subject References' && node.type === 'list' && !node.ordered) {
      subject ||= node.children.some(item => {
        const [p] = item.children;
        return item.children.length === 1 && p.type === 'paragraph' && p.children.length === 1 && p.children[0].type === 'text' && p.children[0].value === id;
      });
    }
  }
  return outcomes === 1 && values === 1 && pass && subject;
}

// Bind the receipt to the first WI-path write, not just to an older reachable blob.
function hasTerminalWrite(root: string, wi: string, head: string, bytes: Buffer, before: ReturnType<typeof parseFrontmatter>, receipt: ReturnType<typeof parseFrontmatter>, git: (...args: string[]) => string): boolean {
  // Same serialization as work set: preserve the fence, line endings and body.
  const raw = new TextDecoder('utf-8', {fatal:true, ignoreBOM:true}).decode(bytes);
  const header = /^(\uFEFF?---(?:ya?ml)?[ \t]*(\r?\n))[\s\S]*?\r?\n(---[ \t]*(?:\r?\n|$))/i.exec(raw);
  if (!header) return false;
  const receipts = [...(before.transition_receipts ?? []),receipt];
  const candidate = {...before,...receipt.to,completed_date:before.completed_date ?? receipt.at.slice(0,10),transition_receipts:receipts};
  const output = Buffer.from(header[1] + yaml.dump(candidate,{noRefs:true,lineWidth:-1}).replaceAll('\n',header[2]) + header[3] + raw.slice(header[0].length));
  const entry = (commit: string) => git('--literal-pathspecs','ls-tree','-z',commit,'--',wi);
  const original = entry(head);
  const oid = execFileSync('git',['--no-replace-objects','hash-object','--stdin'],{cwd:root,input:output,encoding:'utf8'}).trim();
  const terminal = original.replace(/ blob [a-f0-9]{40}\t/, ` blob ${oid}\t`);
  if (terminal === original) return false;

  // A parent on either side of a merge may carry the first edit. Path-limited git log
  // simplifies this history and can hide an edit followed by a revert.
  const tip = git('rev-parse','HEAD').trim();
  const pending = new Set([head]), written = new Set<string>();
  const retainingReceipt = new Set([terminal]);
  const history = git('rev-list','--ancestry-path','--reverse','--topo-order','--parents',`${head}..${tip}`);
  for (const line of history.trim().split('\n').filter(Boolean)) {
    const [commit,...parents] = line.split(' '), tree = entry(commit);
    const fromPreimage = parents.some(p => pending.has(p));
    const fromTerminal = parents.some(p => written.has(p));
    if (!fromPreimage && !fromTerminal) return false;
    if (fromPreimage && tree !== terminal) {
      if (tree !== original || fromTerminal) return false;
      pending.add(commit);
    } else {
      if (!retainingReceipt.has(tree)) {
        const blob = pinnedBlob(root,commit,wi);
        if (!blob) return false;
        const {data} = parseDocumentFrontmatter(blob.toString(),true);
        if (data.id !== before.id || !isDeepStrictEqual(data.transition_receipts?.slice(0,receipts.length),receipts)) return false;
        retainingReceipt.add(tree);
      }
      written.add(commit);
    }
  }
  if (written.has(tip)) return true;
  const file = join(root,wi);
  return pending.has(tip) && (Boolean(lstatSync(file).mode & 0o111) === original.startsWith('100755 ')) && readFileSync(file).equals(output);
}

// Replay the receipt using local Git objects and fetched origin refs, never a live claim or provider.
function publishedTestEvidence(file: string, current: ReturnType<typeof parseFrontmatter>): boolean {
  try {
    const root = process.cwd(), wi = toPosixPath(relative(root, file));
    const git = (...args: string[]) => execFileSync('git', ['--no-replace-objects', ...args], {cwd: root, encoding: 'utf8', stdio: ['ignore','pipe','pipe']});
    const hash = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');
    const r = current.transition_receipts?.at(-1), s = r?.pr_scope;
    if (current.status !== 'completed' || current.lifecycle !== 'active' || r?.category !== 'terminal' || r.item !== canonicalizeWorkItemScopeRef(current.id) || !/^[a-f0-9]{64}$/.test(r.claim_sha256) || !s) return false;
    if (!/^backlog\/[^./\\][^/\\]*\.md$/.test(wi) || realpathSync(file) !== file || !isDeepStrictEqual(s.outputs,[wi])) return false;
    const {pr,prId,repoId,source,head,target,base,inputs,outputs} = s;
    const repo = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/[1-9]\d*$/.exec(pr)?.[1];
    if (!repo || !isDeepStrictEqual(current.links?.pull_requests,[pr]) || !Number.isSafeInteger(prId) || prId < 1 || !Number.isSafeInteger(repoId) || repoId < 1 || source === target || ![head,base].every(oid => /^[a-f0-9]{40}$/.test(oid))) return false;
    if (hash(JSON.stringify({pr,prId,repoId,source,head,target,base,inputs,outputs})) !== s.digest) return false;
    const origin = git('remote','get-url','origin').trim().replace(/\.git$/, '');
    if (![ `https://github.com/${repo}`, `git@github.com:${repo}`, `ssh://git@github.com/${repo}` ].includes(origin)) return false;
    for (const [branch,oid] of [[source,head],[target,base]]) {
      git('check-ref-format',`refs/heads/${branch}`);
      git('merge-base','--is-ancestor',oid,`refs/remotes/origin/${branch}`);
    }
    git('merge-base','--is-ancestor',head,'HEAD');
    const mergeBase = git('merge-base','--all',base,head).trim();
    if (!/^[a-f0-9]{40}$/.test(mergeBase)) return false;
    const diff = git('diff','--no-ext-diff','--no-renames','--ignore-submodules=none','--name-only','-z',mergeBase,head,'--').split('\0').filter(Boolean).sort();
    if (!supportedDiffPaths(diff) || !isDeepStrictEqual(diff,inputs)) return false;
    const bytes = pinnedBlob(root,head,wi);
    if (!bytes || hash(bytes) !== r.before_sha256) return false;
    const before = parseDocumentFrontmatter(bytes.toString(),true).data;
    const tuple = (fm: typeof current) => ({lifecycle:fm.lifecycle,status:fm.status,status_reason:fm.status_reason});
    if (before.type !== 'work-item' || before.id !== current.id || !isDeepStrictEqual(before.links,current.links) || !isDeepStrictEqual(before.transition_receipts ?? [],current.transition_receipts.slice(0,-1)) || !isDeepStrictEqual(r.from,tuple(before)) || !isDeepStrictEqual(r.to,tuple(current))) return false;
    // Construct the writer's ordered receipt; the lint input cannot choose its own serialization.
    const {item,at,before_sha256,category,rule,claim_sha256} = r;
    const receipt = {item,at,before_sha256,category,rule,from:tuple(before),to:tuple(current),claim_sha256,
      pr_scope:{pr,prId,repoId,source,head,target,base,inputs,outputs,digest:s.digest}};
    if (!hasTerminalWrite(root,wi,head,bytes,before,receipt,git)) return false;
    const profile = compilePinnedTransitionProfile(root,verifiedPolicyBlobs(root,head));
    const edge = evaluateTransitionCore(resolveStateVector(profile,before),resolveStateVector(profile,{...before,...r.to}),profile.transitions);
    if (!edge.allowed || edge.matchedRuleId !== r.rule || !profile.transitions.rules.some(rule => rule.id === r.rule && rule.edgeCategory === 'terminal')) return false;
    const config = pinnedBlob(root,head,'.doc-vader/backlog-consumer.json');
    const records = (config && JSON.parse(config.toString()).roots?.records) ?? 'backlog/records';
    if (typeof records !== 'string' || isAbsolute(records) || records.includes('\\') || records.split('/').some(p => !p || p === '.' || p === '..')) return false;
    return Array.isArray(before.links.evidence) && before.links.evidence.some((ref: unknown) => {
      if (typeof ref !== 'string') return false;
      const slug = /^(?:\[\[record-([a-z0-9]+(?:[-_][a-z0-9]+)*)\]\]|record:([a-z0-9]+(?:[-_][a-z0-9]+)*))$/i.exec(ref);
      if (!slug) return false;
      const id = slug[1] ?? slug[2], blob = pinnedBlob(root,head,`${records}/record-${id}.md`);
      if (!blob) return false;
      const {data,content} = parseDocumentFrontmatter(blob.toString(),true);
      return data.type === 'record' && data.id === `record:${id}` && data.subtype === 'test-result' && passingTestBody(content,before.id);
    });
  } catch {
    return false;
  }
}

function describeState(
  profile: CompiledTransitionProfile,
  frontmatter: Record<string, unknown>,
): string {
  const state = resolveStateVector(profile, frontmatter);
  return Object.entries(state)
    .map(([dimension, value]) => `${dimension}=${value ?? "<missing>"}`)
    .join(", ");
}

function toPosixPath(pathValue: string): string {
  return pathValue.replace(/\\/g, "/");
}

/**
 * Resolve files to validate from optional CLI args.
 * - No args: validate all backlog markdown files.
 * - Args present: validate only matching backlog markdown files.
 */
function resolveFilesToValidate(
  allBacklogFiles: string[],
  cliArgs: string[],
  backlogDir: string,
): string[] {
  if (cliArgs.length === 0) {
    return allBacklogFiles;
  }

  const allFilesSet = new Set(allBacklogFiles);
  const selectedFiles: string[] = [];
  const selectedSet = new Set<string>();

  const addIfValid = (candidate: string): void => {
    if (allFilesSet.has(candidate) && !selectedSet.has(candidate)) {
      selectedSet.add(candidate);
      selectedFiles.push(candidate);
    }
  };

  for (const rawArg of cliArgs) {
    if (
      !rawArg ||
      rawArg.startsWith("-") ||
      !rawArg.toLowerCase().endsWith(".md")
    ) {
      continue;
    }

    const normalizedArg = toPosixPath(rawArg.replace(/^\.\/+/, ""));

    if (allFilesSet.has(normalizedArg)) {
      addIfValid(normalizedArg);
      continue;
    }

    if (normalizedArg.startsWith("backlog/")) {
      addIfValid(normalizedArg.slice("backlog/".length));
      continue;
    }

    const absolutePath = isAbsolute(rawArg)
      ? normalize(rawArg)
      : resolve(process.cwd(), rawArg);
    const relativePath = toPosixPath(relative(backlogDir, absolutePath));

    if (!relativePath || relativePath.startsWith("..")) {
      continue;
    }

    addIfValid(relativePath);
  }

  return selectedFiles;
}

/**
 * Main validation function
 */
export function validateFrontmatter(args = process.argv.slice(2)): boolean {
  const {
    ajv,
    workManagementAjv,
    validators,
    schemaValidators,
    transitionProfile,
    supportedTypes,
  } = loadSchemas();
  const consumerConfig = loadConsumerSeverityConfig();
  const backlogDir = resolve(
    process.cwd(),
    consumerConfig.roots?.backlog ?? "backlog",
  );
  const archiveDir = resolve(
    process.cwd(),
    consumerConfig.roots?.archive ?? "backlog/archive",
  );
  const { strict: strictMode, fileArgs } = parseCliArgs(args);
  const allBacklogFiles = collectBacklogMarkdownFiles(backlogDir);
  const files = resolveFilesToValidate(allBacklogFiles, fileArgs, backlogDir);
  let hasViolations = false;
  let warningCount = 0;

  if (files.length === 0) {
    console.log("\nNo backlog frontmatter files to validate.\n");
    return true;
  }

  // First pass: Load all work-items into a map for dependency checking
  const workItemsMap = new Map<string, WorkItemRef>();

  for (const file of allBacklogFiles) {
    try {
      const filePath = join(backlogDir, file);
      const content = readFileSync(filePath, "utf-8");
      const frontmatter = parseFrontmatter(content);
      if (frontmatter.type !== "work-item") {
        continue;
      }

      const fileBasename = file.replace(/\.md$/, "");
      const fileLeafBasename = fileBasename.split("/").pop() || fileBasename;
      const id =
        typeof frontmatter.id === "string" ? frontmatter.id : fileBasename;
      const status =
        typeof frontmatter.status === "string" ? frontmatter.status : "";
      const title =
        typeof frontmatter.title === "string" ? frontmatter.title : file;

      workItemsMap.set(fileBasename, { status, file, id, title });
      const existingByLeaf = workItemsMap.get(fileLeafBasename);
      if (existingByLeaf && existingByLeaf.file !== file) {
        console.error(
          `Backlog frontmatter error: multiple work items share the same leaf name "${fileLeafBasename}": ` +
            `${existingByLeaf.file} and ${file}. ` +
            "Use a unique file name or reference work items by full path or id.",
        );
        hasViolations = true;
      } else if (!existingByLeaf) {
        workItemsMap.set(fileLeafBasename, { status, file, id, title });
      }
      if (typeof frontmatter.id === "string") {
        workItemsMap.set(id, { status, file, id, title });
      }
    } catch {
      // Will be caught in main validation loop
    }
  }

  console.log(
    `\nValidating ${files.length} backlog frontmatter file(s) against JSON schema...\n`,
  );

  // Second pass: Validate each backlog frontmatter file
  for (const file of files) {
    if (shouldSkipArchiveValidation(file, backlogDir, archiveDir, consumerConfig)) {
      continue;
    }

    try {
      const filePath = join(backlogDir, file);
      const content = readFileSync(filePath, "utf-8");
      const frontmatter = parseFrontmatter(content);
      const type = frontmatter.type;
      const validator = resolveValidatorForFrontmatter(
        ajv,
        workManagementAjv,
        validators,
        schemaValidators,
        frontmatter,
      );

      if (!validator) {
        hasViolations = true;
        const received = typeof type === "string" ? type : "<missing>";
        console.error(`❌ ${file}`);
        console.error(
          `   /type: Unsupported frontmatter type '${received}'. Supported types: [${supportedTypes.join(
            ", ",
          )}]`,
        );
        console.error();
        continue;
      }

      const valid = validator(frontmatter);

      const diagnostics: FrontmatterDiagnostic[] = [];
      const strictMaskingNotices = new Set<string>();

      // Schema validation errors
      if (!valid && validator.errors) {
        hasViolations = true;

        for (const error of validator.errors) {
          const path = error.instancePath || "(root)";
          const message = error.message || "validation error";

          diagnostics.push({
            code: "schema-validation",
            path,
            message:
              error.params && Object.keys(error.params).length > 0
                ? `${message} params=${JSON.stringify(error.params)}`
                : message,
            severity: "error",
          });
        }
      }

      // Work-item-only validations: status transitions and dependency checks
      if (type === "work-item") {
        const isDefaultWorkManagementWorkItem =
          isWorkManagementWorkItemSchema(frontmatter);
        const status = frontmatter.status as string;
        const previousFrontmatter = getPreviousFrontmatterFromGit(file);
        const previousStatus =
          typeof previousFrontmatter?.status === "string"
            ? previousFrontmatter.status
            : null;
        const previousReason =
          typeof previousFrontmatter?.status_reason === "string"
            ? previousFrontmatter.status_reason.trim()
            : null;
        const currentReason =
          typeof frontmatter.status_reason === "string"
            ? frontmatter.status_reason.trim()
            : null;

        if (
          previousFrontmatter &&
          status === previousStatus &&
          currentReason !== previousReason
        ) {
          diagnostics.push({
            code: "transition-reason-churn",
            path: "/status_reason",
            message: "Status reason changed without changing status",
            severity: "warn",
            semantic: true,
          });
        }

        const pullRequests = Array.isArray(frontmatter.links?.pull_requests)
          ? (frontmatter.links.pull_requests as string[])
          : [];

        const isEnteringCompleted =
          status === "completed" && previousStatus !== "completed";
        if (isEnteringCompleted && pullRequests.length === 0) {
          diagnostics.push({
            code: "completed-pr-link",
            path: "/links/pull_requests",
            message:
              "Work item is entering 'completed' but has no linked pull request",
            severity: "error",
          });
        }

        const legacyDependsOn = Array.isArray(frontmatter.links?.depends_on)
          ? (frontmatter.links.depends_on as string[])
          : [];
        const canonicalDependsOn = extractCanonicalRelationshipDependencies(
          content,
        ).map((ref) => `[[${ref}]]`);
        const dependencyRefs = [...legacyDependsOn, ...canonicalDependsOn];

        if (status === "completed") {
          for (const dep of dependencyRefs) {
            const depRef = extractWikilinkTarget(dep);
            if (!depRef) {
              continue;
            }

            const depItem = workItemsMap.get(depRef);

            if (!depItem) {
              diagnostics.push({
                code: "depends-on-not-found",
                path: "/links/depends_on",
                message: `Dependency '${dep}' not found in backlog`,
                severity: "error",
              });
            } else if (!["completed", "aborted"].includes(depItem.status)) {
              diagnostics.push({
                code: "depends-on-completed-required",
                path: "/links/depends_on",
                message: `Dependency '${dep}' (${depItem.id}: ${depItem.title}) must be terminal before work item can enter 'completed' but is '${depItem.status}'`,
                severity: "error",
              });
            }
          }
        }

        const terminalStatuses = ["completed", "aborted"];
        const isTerminal = terminalStatuses.includes(status);
        const isEnteringTerminal =
          isTerminal && !terminalStatuses.includes(previousStatus ?? "");
        const shouldEnforceClosedInvariants =
          isTerminal &&
          (isEnteringTerminal || hasBacklogFileChangedSinceComparison(file));

        if (shouldEnforceClosedInvariants) {
          const closedStatusReason =
            typeof frontmatter.status_reason === "string"
              ? frontmatter.status_reason.trim()
              : "";
          const completedDate =
            typeof frontmatter.completed_date === "string"
              ? frontmatter.completed_date.trim()
              : "";

          if (!closedStatusReason) {
            diagnostics.push({
              code: "closed-missing-reason",
              path: "/status_reason",
              message: "Work item is terminal but status_reason is missing",
              severity: "error",
            });
          }

          if (!completedDate) {
            diagnostics.push({
              code: "closed-missing-completed-date",
              path: "/completed_date",
              message: "Work item is terminal but completed_date is missing",
              severity: "error",
            });
          }

          const legacy = legacyAuditEvidence(parseDocumentFrontmatter(content,true).content, frontmatter.links?.evidence);
          if (legacy === "invalid" || (legacy === "absent" && !publishedTestEvidence(filePath,frontmatter))) {
            diagnostics.push({
              code: "closed-missing-evidence-note",
              path: "/body",
              message:
                "Work item is terminal but lacks a verified published passing test Record or valid legacy audit evidence note",
              severity: "error",
            });
          }
        }

        if (
          isDefaultWorkManagementWorkItem &&
          previousFrontmatter &&
          typeof status === "string"
        ) {
          try {
            const previousState = resolveStateVector(
              transitionProfile,
              previousFrontmatter,
            );
            const currentState = resolveStateVector(
              transitionProfile,
              frontmatter,
            );
            const transition = evaluateTransition(
              previousState,
              currentState,
              transitionProfile.transitions,
            );

            if (!transition.allowed) {
              diagnostics.push({
                code: "status-transition-invalid",
                path: "/status",
                message: `Invalid transition from '${describeState(
                  transitionProfile,
                  previousFrontmatter,
                )}' to '${describeState(transitionProfile, frontmatter)}'`,
                severity: "error",
              });
            }
          } catch (error) {
            diagnostics.push({
              code: "status-transition-state-invalid",
              path: "/status",
              message: (error as Error).message,
              severity: "error",
            });
          }
        }

        if (dependencyRefs.length > 0) {
          for (const dep of dependencyRefs) {
            const depRef = extractWikilinkTarget(dep);
            if (depRef) {
              const depItem = workItemsMap.get(depRef);

              if (!depItem) {
                diagnostics.push({
                  code: "depends-on-not-found",
                  path: "/links/depends_on",
                  message: `Dependency '${dep}' not found in backlog`,
                  severity: "error",
                });
              } else if (
                isDefaultWorkManagementWorkItem &&
                !isWithinPath(join(backlogDir, file), archiveDir) &&
                isTerminal &&
                !terminalStatuses.includes(depItem.status)
              ) {
                diagnostics.push({
                  code: "depends-on-closed-required",
                  path: "/links/depends_on",
                  message: `Dependency '${dep}' (${depItem.id}: ${depItem.title}) must be terminal but is '${depItem.status}'`,
                  severity: "error",
                });
              } else if (
                status === "running" &&
                !["running", "completed", "aborted"].includes(depItem.status)
              ) {
                diagnostics.push({
                  code: "depends-on-in-progress-required",
                  path: "/links/depends_on",
                  message: `Dependency '${dep}' (${depItem.id}: ${depItem.title}) must be 'running', 'completed', or 'aborted' but is '${depItem.status}'`,
                  severity: "error",
                });
              }
            }
          }
        }

        if (shouldEnforceClosedInvariants && status === "completed") {
          const uncheckedTasks = extractUncheckedChecklistItemsFromSection(
            content,
            "Tasks",
          );
          const uncheckedAcceptance = extractUncheckedChecklistItemsFromSection(
            content,
            "Acceptance Criteria",
          );

          if (uncheckedTasks.length > 0) {
            diagnostics.push({
              code: "closed-unchecked-tasks",
              path: "/status",
              message: `Work item is terminal but has unchecked Tasks checklist items (${uncheckedTasks.length})`,
              severity: "error",
            });
          }

          if (uncheckedAcceptance.length > 0) {
            diagnostics.push({
              code: "closed-unchecked-acceptance",
              path: "/status",
              message: `Work item is terminal but has unchecked Acceptance Criteria checklist items (${uncheckedAcceptance.length})`,
              severity: "error",
            });
          }
        }
      }

      let printedHeader = false;

      for (const diagnostic of diagnostics) {
        const strictResult = applyStrictSeverity(
          diagnostic,
          strictMode,
          consumerConfig,
        );
        const effectiveSeverity = strictResult.severity;

        if (effectiveSeverity === "error") {
          hasViolations = true;
        } else if (effectiveSeverity === "warn") {
          warningCount += 1;
        }

        if (!printedHeader) {
          printedHeader = true;
          console.error(`❌ ${file}`);
        }

        if (strictResult.masked) {
          strictMaskingNotices.add(
            `strict escalation masked by consumer policy for diagnostic '${diagnostic.code}'`,
          );
        }

        console.error(
          `   [${effectiveSeverity}] ${diagnostic.path}: ${diagnostic.message}`,
        );
      }

      for (const notice of strictMaskingNotices) {
        console.error(`   [info] ${notice}`);
      }

      if (printedHeader) {
        console.error();
      }
    } catch (e) {
      hasViolations = true;

      console.error(`❌ ${file}: ${(e as Error).message}\n`);
    }
  }

  if (!hasViolations) {
    console.log("✅ All backlog frontmatter files passed schema validation\n");
    if (warningCount > 0) {
      console.log(`⚠️  ${warningCount} warning(s) reported`);
    }
  } else {
    console.error(
      "\n❌ Schema validation failed. Please fix the above issues.\n",
    );
  }

  return !hasViolations;
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const success = validateFrontmatter();
  process.exit(success ? 0 : 1);
}
