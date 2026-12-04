---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60539
title: Set canonical Work Item state with transition receipts
type: work-item
subtype: task
lifecycle: active
status: completed
status_reason: completed
priority: critical
completed_date: '2026-12-03'
commits:
  d855b000486bba5544a9659660f84b4d97ab12bc: 'feat(work): commit verified state transitions (WI-60539)'
links:
  depends_on:
    - '[[60538-add-template-backed-dv-create]]'
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/134
  evidence:
    - '[[record-e3c-wi-60539-test]]'
tags:
  - afk
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60539
    at: '2026-12-03T07:56:12.205Z'
    before_sha256: 34deb61ef15cd194884185bf705a0790f3fc513cd8caac1ea65be7da708c7ce0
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
  - item: wi:60539
    at: '2026-12-03T19:33:41.018Z'
    before_sha256: 6fa650245a0a995a5acdbfce91693318cc5d0b43d3a3ef30ef3b083daf5d2dc7
    category: execution
    rule: forward-ready-to-running
    from:
      lifecycle: active
      status: ready
      status_reason: prioritized
    to:
      lifecycle: active
      status: running
      status_reason: implementation
    claim_sha256: 32908f8257afe15d083ab196966f019b2a15ab2968bcc318dc57a970b9d67368
  - item: wi:60539
    at: '2026-12-03T22:01:57.437Z'
    before_sha256: c9e093a8d475af2817c11d9262f1bd825d52e65fdaa27806105681b6c957767f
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
    claim_sha256: 32908f8257afe15d083ab196966f019b2a15ab2968bcc318dc57a970b9d67368
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/134
      prId: 5633734977
      repoId: 1095948626
      source: pilot-readiness/e3-work-set-implementation
      head: 01509976d4dbcb0933e4d848ce28569c90954576
      target: staging
      base: 9658f62ab728726c77c25da02bb6bbfb4dcb3696
      inputs:
        - .changeset/work-set.md
        - backlog/60539-set-canonical-work-item-state.md
        - backlog/records/record-e3c-wi-60539-test.md
        - cli/doc-vader.ts
        - lib/runtime/sqlite-json.ts
        - lib/task/record.ts
        - lib/task/transition.ts
        - lib/work-management/state-transition-evaluator.ts
        - lib/work-management/transition-profile.ts
        - lib/work/command-inventory.ts
        - lib/work/pull-request-scope.ts
        - lib/work/set-state.ts
        - schemas/work-management/contracts/work-item-structure.json
        - schemas/work-management/support/transition-profile.schema.json
        - schemas/work-management/workflows/default/transition-profile.json
        - tests/claim-command.test.ts
        - tests/helper/published-work-pr.ts
        - tests/task-command.test.ts
        - tests/work-pr-scope.test.ts
        - tests/work-set.test.ts
      outputs:
        - backlog/60539-set-canonical-work-item-state.md
      digest: cbcf55032ee20d0d2682519c3f40b974c17d4fd0aa2e15a3d701d9808278581d
---

## Goal

Implement dv work set with profile-governed admission, claim-bound execution and terminal transitions, and a durable same-item receipt.

## Tasks

- [x] Validate the unique canonical target, schema, transition profile, and authority.

- [x] Serialize writers and verify atomic replacement of state and receipt.


## Acceptance Criteria

- [x] Only an exact approved draft-to-ready admission can proceed without an execution claim.

- [x] Pre-commit failure leaves canonical bytes intact; failed verification identifies a committed change.

- [x] Success and failure emit machine-readable results and preserve unrelated data and body.

## Relationships

- `depends_on`: `work-item:60538`
