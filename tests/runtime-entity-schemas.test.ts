import { describe, expect, it } from "vitest";
import {
  RUNTIME_SCHEMA_VERSION,
  RuntimeClaimSchema,
  RuntimeExecutionLogEntrySchema,
  isRuntimeClaim,
  isRuntimeExecutionLogEntry,
} from "../lib/runtime/entity-schemas.js";

describe("runtime entity schemas", () => {
  it("keeps claim and execution audit payloads without lock schemas", () => {
    const claim = {
      schema_version: RUNTIME_SCHEMA_VERSION,
      claim_token: "claim-60555",
      target_type: "task",
      target_id: "wi-60555",
      holder: "agent",
      created_at: "2099-01-01T00:00:00.000Z",
      expires_at: "2099-01-01T01:00:00.000Z",
    };
    const execution = {
      schema_version: RUNTIME_SCHEMA_VERSION,
      claim_token: claim.claim_token,
      target_type: claim.target_type,
      target_id: claim.target_id,
      created_at: claim.created_at,
      state: "running" as const,
      reason: "started" as const,
      detail: { code: "x-runtime-claim-started" },
    };

    expect(RuntimeClaimSchema.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
    expect(isRuntimeClaim(claim)).toBe(true);
    expect(isRuntimeExecutionLogEntry(execution)).toBe(true);
    expect(RuntimeExecutionLogEntrySchema).toBeDefined();
  });
});
