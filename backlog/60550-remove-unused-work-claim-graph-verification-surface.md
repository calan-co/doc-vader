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

- [x] Obtain independent review and merge through the protected PR flow; do not start the next retirement cut before merge.

## Acceptance Criteria

- [x] At the public lib/work barrel seam, renewWorkClaimWithGraphVerification and its option/result types are absent; no remaining source, CLI, or test imports the retired module.

- [x] The focused red-to-green regression, TypeScript typecheck, and affected Work/runtime tests pass after deletion.

- [x] The PR changes only the unused claim-verification module, its exports, its dedicated tests, and genuine governed tracking evidence; it does not alter lock, claim, lifecycle, migration, projection, PR-scope, or provider behavior.

- [x] The implementation is independently reviewed and merged at an exact protected PR base/head before any C2 work begins.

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
