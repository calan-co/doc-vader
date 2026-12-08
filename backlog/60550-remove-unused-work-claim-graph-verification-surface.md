---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60550
title: Remove unused Work claim graph-verification surface
type: work-item
subtype: task
lifecycle: active
status: completed
status_reason: completed
priority: high
completed_date: '2026-12-08'
links:
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/159
  evidence:
    - '[[record-wi60550-c1-validation]]'
    - '[[record-wi60550-c1-final-90cf2c75]]'
tags:
  - afk
  - work-management
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60550
    at: '2026-12-08T03:37:31.036Z'
    before_sha256: f6db9652a4f00947ebe06015b9f448da645d7a643c09088685e2ae0604fc7fcc
    category: admission
    rule: forward-draft-to-ready
    from:
      lifecycle: draft
      status: draft
      status_reason: awaiting-approval
    to:
      lifecycle: active
      status: ready
      status_reason: prioritized
  - item: wi:60550
    at: '2026-12-08T07:09:57.844Z'
    before_sha256: b14d93a78d558188e96c66123e588b25d93b7e5811e019f7234c6c9e06f050c8
    category: execution
    rule: rollback-completed-to-running-for-pr-workflow
    from:
      lifecycle: active
      status: completed
      status_reason: completed
    to:
      lifecycle: active
      status: running
      status_reason: reverting-for-pr-workflow
    claim_sha256: 5a65092c6d255784fa4eb17a83364a80066be23b5cd4beaf8ab848b59ac53a1f
  - item: wi:60550
    at: '2026-12-08T09:58:07.355Z'
    before_sha256: 8f00139558976d8313dbb98b17a17098670c537b220ca29bed754541937529ac
    category: terminal
    rule: completed-from-ready
    from:
      lifecycle: active
      status: ready
      status_reason: recoverable
    to:
      lifecycle: active
      status: completed
      status_reason: completed
    claim_sha256: f5003e9a6f5c2b2fd54496dadccc69e28acfee7dd30947a004ebfe434490c61a
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/159
      prId: 5705219533
      repoId: 1095948626
      source: pilot-readiness/wi60550-claim-verification-removal
      head: f1f89592d921a0b9db3de6bd0e76c588d9c35ca0
      target: staging
      base: 240537896277b10ebfa95104c2174794a5fa756c
      inputs:
        - .changeset/remove-work-claim-verification.md
        - backlog/60550-remove-unused-work-claim-graph-verification-surface.md
        - backlog/records/record-wi60550-c1-final-90cf2c75.md
        - backlog/records/record-wi60550-c1-validation.md
        - docs/how-to/implementation-plans/doc-vader-work-item-claim-scope-mvp-prd.json
        - docs/how-to/implementation-plans/doc-vader-work-item-claim-scope-mvp-prd.md
        - lib/work/claim-verification.ts
        - lib/work/index.ts
        - tests/work-claim-verification-removal.contract.ts
        - tests/work-claim-verification-removal.test.ts
        - tests/work-claim-verification.test.ts
        - tsconfig.json
      outputs:
        - backlog/60550-remove-unused-work-claim-graph-verification-surface.md
      digest: 9a891bc4fb9a79318db504249264341dcb1dc081836b37a542164f032db436fd
---

## Goal

Remove the unused public Work claim graph-verification renewal surface without changing claim, lock, lifecycle, migration, or PR-scope behavior.

## Background

- WI-60549 requires this as the first isolated retirement cut before PR-scope decoupling, legacy-lock migration, or lock-surface deletion.

- The exact inventory at origin/staging f69c777e is lib/work/claim-verification.ts, its lib/work/index.ts re-export, and tests/work-claim-verification.test.ts; no production caller or CLI binding imports the renewal function.

## Tasks

- [x] Reconfirm every caller and public export of renewWorkClaimWithGraphVerification at the PR base and record the inventory in review evidence.

- [x] Red: add a public-barrel regression proving the deprecated renewal export is absent; it must fail against the current base.

- [x] Green: remove only the unused module, barrel exports, and obsolete dedicated test, then run the focused test, typecheck, and relevant Work tests.

- [x] Obtain independent review and required CI; protected merge remains required before the next retirement cut.

## Acceptance Criteria

- [x] At the public lib/work barrel seam, renewWorkClaimWithGraphVerification and its option/result types are absent; no remaining source, CLI, or test imports the retired module.

- [x] The focused red-to-green regression, TypeScript typecheck, and affected Work/runtime tests pass after deletion.

- [x] The PR changes only the unused claim-verification module, its exports, its dedicated tests, and genuine governed tracking evidence; it does not alter lock, claim, lifecycle, migration, projection, PR-scope, or provider behavior.

- [x] The implementation has independent review and required CI at an exact protected PR base/head; protected merge remains required before any C2 work begins.

## Relationships

- `part_of`: `work-item:60549`

- `depends_on`: `work-item:60539`

## Scope

### Success Criteria

- Restrict code changes to the module, barrel exports, dedicated test, and minimal public-barrel regression.

### Non-Goals

- Lock CLI/API/store/projection

- claim lifecycle

- runtime migrations

- PR-scope verification

- provider integration

- WI-60546 and WI-60547 implementation

## Testing

### Strategy

Public-barrel regression first, then focused Vitest, typecheck, and affected Work/runtime tests.

### Scenarios

- The red assertion fails before deletion and passes only after the public export is removed.
