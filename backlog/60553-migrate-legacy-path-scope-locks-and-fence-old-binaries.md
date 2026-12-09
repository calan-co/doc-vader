---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60553
title: Migrate legacy path and scope locks with a mixed-version fence
type: work-item
subtype: task
lifecycle: active
status: completed
status_reason: completed
priority: high
completed_date: '2026-12-09'
links:
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/166
  evidence:
    - '[[record-wi60553-c3-final-387e342]]'
tags:
  - afk
  - work-management
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60553
    at: '2026-12-09T03:56:37.093Z'
    before_sha256: 4b68f8548490c6cd03f70265d7d1ed9a1e0ab175f6a463571b0a35b3f07c94cc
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
  - item: wi:60553
    at: '2026-12-09T04:24:02.849Z'
    before_sha256: 3292fef125737037a10b51760d5c78a8e7880b4f0f1cca7b7dec3734173af244
    category: execution
    rule: rollback-ready-to-draft
    from:
      lifecycle: active
      status: ready
      status_reason: prioritized
    to:
      lifecycle: draft
      status: draft
      status_reason: awaiting-approval
    claim_sha256: 1b442a4468c62b1df582acbafe82cfee3060d8d4d4f4f32195d14ed17d34a64e
  - item: wi:60553
    at: '2026-12-09T04:36:40.442Z'
    before_sha256: 91d68decd66998735a0610bbd06d6b29410c74ab5e37f03ea70fd569db19740a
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
  - item: wi:60553
    at: '2026-12-09T16:13:45.961Z'
    before_sha256: 112ed990e2a66aaa69ab94a54b165520e0d78c38f76c2cd3f0cdfd13eb14f16b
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
    claim_sha256: 8e08331b268b843b25b281f98c99a6113583d394b63ed8bc2b3c14ec21e2af19
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/166
      prId: 5727633412
      repoId: 1095948626
      source: pilot-readiness/wi60553-c3-execution
      head: 7dce95073c7232d2268f51a9ef8926a001e1dc45
      target: staging
      base: d4723587390f76e279de5e9c28c5e7352cffdf70
      inputs:
        - .changeset/retire-legacy-runtime-lock-rows.md
        - backlog/60553-migrate-legacy-path-scope-locks-and-fence-old-binaries.md
        - backlog/records/record-wi60553-c3-final-387e342.md
        - lib/runtime/sqlite-store.ts
        - tests/helpers/work-graph-uac-fixture.ts
        - tests/runtime-sqlite-store.test.ts
      outputs:
        - backlog/60553-migrate-legacy-path-scope-locks-and-fence-old-binaries.md
      digest: 0daa2e80e464d77dbc41c1fa5bfc3a9e3c7cd58350d1650b2edf8ec0e8e3c602
---

## Goal

Retire only known legacy path and scope lock rows from an opened or explicitly targeted runtime store transactionally, preserve claim/event/receipt history, and fence older binaries from recreating lock authority.

## Background

- WI-60550 and WI-60552 are merged retirement cuts for verification and protected-PR lifecycle/evidence decoupling.

- WI-60549 requires C3 before C4 lock-surface removal.

## Tasks

- [x] Add red public regressions for deterministic legacy-row detection, transactional retirement receipts/counts, history preservation, and old-binary refusal.

- [x] Implement only the targeted-store migration and mixed-version fence with short atomic same-store writes.

- [x] Preserve the requirement that C3 receive focused validation, independent review, and protected merge before C4 begins.

## Acceptance Criteria

- [x] Only known legacy path/scope lock rows in an opened or explicitly targeted store are retired transactionally with per-store receipt counts; claims, events, and receipts remain intact.

- [x] An older binary fails closed with an operator-visible compatibility failure before it can recreate lock authority.

- [x] C3 performs no broad store scan, direct SQLite/filesystem cleanup, history rewrite, or C4 CLI/API/store/projection removal.

- [x] C4 remains frozen until C3 has focused validation, independent review, required CI, and protected merge.

## Relationships

- `part_of`: `work-item:60549`

- `depends_on`: `work-item:60552`

## Scope

### Success Criteria

- Deterministic targeted legacy-row migration with durable receipts and counts.

- Fail-closed mixed-version fence.

### Non-Goals

- Broad runtime-store scanning

- Direct SQLite or filesystem cleanup

- Lock CLI/API/store/projection removal

- C4 implementation

## Testing

### Strategy

Public red-green migration and compatibility regressions.

### Scenarios

- Targeted store preserves claim/event/receipt history.

- Unknown or non-legacy rows are retained.

- Older version refuses before lock recreation.
