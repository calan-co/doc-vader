---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60555
title: Remove retired legacy runtime lock surface
type: work-item
subtype: task
lifecycle: active
status: completed
status_reason: completed
priority: high
completed_date: '2026-12-10'
links:
  evidence:
    - '[[record-wi60555-c4-final-a0c9450]]'
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/168
tags:
  - afk
  - work-management
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60555
    at: '2026-12-09T19:56:38.505Z'
    before_sha256: 20eb8ab4f921e693da1a4a5f801ebc961eca1bbf71619ca52cce7106d782aedc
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
  - item: wi:60555
    at: '2026-12-10T07:29:52.959Z'
    before_sha256: ac23f4e3818a5fe11809a25a2e671bb9b020602e77c7d68aa247f04445698932
    category: terminal
    rule: completed-from-running
    from:
      lifecycle: active
      status: running
      status_reason: implementation
    to:
      lifecycle: active
      status: completed
      status_reason: completed
    claim_sha256: e04b8e8c4326f0a0804522bfc300c0b3edcb173d07b12720e64d5fcc00887409
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/168
      prId: 5741883463
      repoId: 1095948626
      source: pilot-readiness/wi60555-c4-execution
      head: ec829cfd05859098150999e1dca4a3d60253e3d9
      target: staging
      base: 2327a426e9900a702d5969ca19efcfe4c8e0db16
      inputs:
        - .changeset/remove-legacy-lock-command.md
        - .dv/templates/reference/task/sandcastle-prompt.md.tpl
        - backlog/60555-remove-retired-legacy-runtime-lock-surface.md
        - backlog/records/record-wi60555-c4-final-a0c9450.md
        - cli/doc-vader.ts
        - lib/runtime/entity-schemas.ts
        - lib/runtime/index.ts
        - lib/runtime/scope-locks.ts
        - lib/runtime/sqlite-store.ts
        - lib/task/claims.ts
        - lib/task/ready.ts
        - lib/task/record.ts
        - lib/task/recover.ts
        - lib/task/recovery-state.ts
        - lib/task/runtime.ts
        - lib/task/show.ts
        - lib/task/status.ts
        - lib/task/transition.ts
        - lib/work-management/index.ts
        - lib/work/index.ts
        - lib/work/projection.ts
        - lib/work/pull-request-scope.ts
        - lib/work/set-state.ts
        - tests/backlog-scan.test.ts
        - tests/canonical-task-model.test.ts
        - tests/claim-command.test.ts
        - tests/fixtures/work-graph-uac/expected/edges.json
        - tests/fixtures/work-graph-uac/expected/export.dot
        - tests/fixtures/work-graph-uac/expected/export.json
        - tests/fixtures/work-graph-uac/expected/summary.txt
        - tests/helpers/work-graph-uac-fixture.ts
        - tests/lock-command.test.ts
        - tests/runtime-entity-schemas.test.ts
        - tests/runtime-scope-locks.test.ts
        - tests/runtime-sqlite-store.test.ts
        - tests/task-command.test.ts
        - tests/work-command-authority.test.ts
        - tests/work-graph-uac-review.test.ts
        - tests/work-management.test.ts
        - tests/work-pr-scope.test.ts
        - tests/work-projection.test.ts
        - tests/work-set.test.ts
      outputs:
        - backlog/60555-remove-retired-legacy-runtime-lock-surface.md
      digest: e05ab7242695ff5dc126804c5255123fbeadec33fbc35728701a3894d4fd96bd
---

## Goal

Remove the legacy path/scope lock CLI, APIs, store/projection surface, and claim-gated path authority after C3 retirement while preserving short atomic runtime operations and claim audit lineage.

## Background

- C1, C2, and C3 are protected-merged retirement cuts for WI-60549.

- C3 fenced and retired legacy path/scope lock rows; C4 is the final surface removal cut.

## Tasks

- [x] Add red public regressions that removed legacy lock commands/APIs/projections are unavailable while claim audit and atomic runtime operations remain.

- [x] Remove only retired legacy lock surface and claim-gated path authority.

- [x] Preserve the requirement that downstream closure remain gated on focused validation, independent review, required CI, and protected merge.

## Acceptance Criteria

- [x] Legacy path/scope lock CLI, API, store, and projection surfaces are removed without compatibility aliases.

- [x] Claims retain assignment, TTL, and audit lineage; short atomic runtime operations remain intact without path authority.

- [x] No speculative runtime redesign, broad migration, direct cleanup, or unrelated workflow change is included.

- [x] Downstream closure remains gated on focused validation, independent review, required CI, and protected merge.

## Relationships

- `part_of`: `work-item:60549`

- `depends_on`: `work-item:60553`

## Scope

### Success Criteria

- Legacy lock surface absent.

- Claims/audit and atomic runtime behavior preserved.

### Non-Goals

- New locking abstraction

- Runtime redesign

- Broad data migration

## Testing

### Strategy

Public removal and claim-audit regressions.

### Scenarios

- Removed commands and exports fail as absent.

- Claim audit and atomic operations continue.
