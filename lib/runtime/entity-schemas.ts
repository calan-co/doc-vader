import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { Type, type Static, type TSchema } from "@sinclair/typebox";

const JSON_SCHEMA_2020_12 = "https://json-schema.org/draft/2020-12/schema";
const JSON_SCHEMA_2020_12_OPTIONS = { $schema: JSON_SCHEMA_2020_12 } as const;

export const RUNTIME_SCHEMA_VERSION = "runtime-entity/v1" as const;

const RUNTIME_EXECUTION_STATE_VALUES = ["running", "completed", "halted", "failed"] as const;
const RUNTIME_EXECUTION_HALTED_REASONS = ["conflict", "blocked", "invalid", "expired", "revoked", "cancelled"] as const;
const RUNTIME_EXECUTION_REASON_VALUES = ["started", "success", "error", ...RUNTIME_EXECUTION_HALTED_REASONS] as const;
const SOURCE_STYLE_DETAIL_CODE_PATTERN = "^(?:x-[a-z0-9]+(?:-[a-z0-9]+)*|[a-z][a-z0-9]*(?:-[a-z0-9]+)*)$";
const TARGET_TYPE_PATTERN = "^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$";

function literals(values: readonly [string, ...string[]]) {
  return values.map((value) => Type.Literal(value)) as unknown as [TSchema, ...TSchema[]];
}

const timestamp = Type.String({ format: "date-time" });
const metadata = Type.Record(Type.String(), Type.Unknown());

export const RuntimeDetailCodeSchema = Type.String({ minLength: 1, maxLength: 128, pattern: SOURCE_STYLE_DETAIL_CODE_PATTERN });
export const RuntimeExecutionStateSchema = Type.Union(literals(RUNTIME_EXECUTION_STATE_VALUES));
export const RuntimeExecutionReasonSchema = Type.Union(literals(RUNTIME_EXECUTION_REASON_VALUES));
export const RuntimeExecutionStateReasonMatrix = {
  running: ["started"],
  completed: ["success"],
  failed: ["error"],
  halted: RUNTIME_EXECUTION_HALTED_REASONS,
} as const;
export type RuntimeExecutionState = keyof typeof RuntimeExecutionStateReasonMatrix;
export type RuntimeExecutionReason = (typeof RuntimeExecutionStateReasonMatrix)[RuntimeExecutionState][number];

export const RuntimeDetailSchema = Type.Object({
  code: RuntimeDetailCodeSchema,
  message: Type.Optional(Type.String({ minLength: 1 })),
}, { additionalProperties: false, patternProperties: { "^x-[a-z0-9]+(?:-[a-z0-9]+)*$": Type.Unknown() } });

export const RuntimeClaimSchema = Type.Object({
  schema_version: Type.Literal(RUNTIME_SCHEMA_VERSION),
  claim_token: Type.String({ minLength: 1 }),
  target_type: Type.String({ pattern: TARGET_TYPE_PATTERN }),
  target_id: Type.String({ minLength: 1 }),
  holder: Type.String({ minLength: 1 }),
  created_at: timestamp,
  expires_at: timestamp,
  last_seen_at: Type.Optional(timestamp),
  metadata: Type.Optional(metadata),
}, { ...JSON_SCHEMA_2020_12_OPTIONS, additionalProperties: false });

function executionVariant(state: RuntimeExecutionState, reason: RuntimeExecutionReason) {
  return Type.Object({
    schema_version: Type.Literal(RUNTIME_SCHEMA_VERSION),
    claim_token: Type.String({ minLength: 1 }),
    target_type: Type.String({ pattern: TARGET_TYPE_PATTERN }),
    target_id: Type.String({ minLength: 1 }),
    created_at: timestamp,
    detail: RuntimeDetailSchema,
    state: Type.Literal(state),
    reason: Type.Literal(reason),
  }, { ...JSON_SCHEMA_2020_12_OPTIONS, additionalProperties: false });
}

export const RuntimeExecutionLogEntrySchema = Type.Union([
  executionVariant("running", "started"),
  executionVariant("completed", "success"),
  executionVariant("failed", "error"),
  Type.Union(RUNTIME_EXECUTION_HALTED_REASONS.map((reason) => executionVariant("halted", reason)) as [ReturnType<typeof executionVariant>, ...ReturnType<typeof executionVariant>[]]),
], { ...JSON_SCHEMA_2020_12_OPTIONS });

export type RuntimeClaim = Static<typeof RuntimeClaimSchema>;
export type RuntimeExecutionLogEntry = Static<typeof RuntimeExecutionLogEntrySchema>;

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validateClaim = ajv.compile(RuntimeClaimSchema);
const validateExecutionLogEntry = ajv.compile(RuntimeExecutionLogEntrySchema);

export function isRuntimeClaim(value: unknown): value is RuntimeClaim { return validateClaim(value); }
export function isRuntimeExecutionLogEntry(value: unknown): value is RuntimeExecutionLogEntry { return validateExecutionLogEntry(value); }
export function assertRuntimeClaim(value: unknown): asserts value is RuntimeClaim {
  if (!isRuntimeClaim(value)) throw new Error("Invalid runtime claim payload.");
}
export function assertRuntimeExecutionLogEntry(value: unknown): asserts value is RuntimeExecutionLogEntry {
  if (!isRuntimeExecutionLogEntry(value)) throw new Error("Invalid runtime execution log entry payload.");
}
