---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60544
title: Pin linked PR base for Work recovery
type: work-item
subtype: bug
lifecycle: active
status: completed
status_reason: completed
priority: high
completed_date: '2026-12-06'
commits:
  ec7c45b5bd88c0681ce4388a70988411011655c8: 'fix(work): verify PR base recovery inputs at completion (wi-60544)'
links:
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/146
  evidence:
    - '[[record-wi60544-pr146-recovery-tests]]'
  reference:
    - '[[record-20261205-065008-60544]]'
tags:
  - afk
  - runtime
  - recovery
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60544
    at: '2026-12-05T06:52:46.930Z'
    before_sha256: 5216ddb40e60cf65a83beaea7f581f3a44aac640f693d267dc9a24b990ad5f89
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
  - item: wi:60544
    at: '2026-12-05T07:08:48.339Z'
    before_sha256: e95eb1db1ad0c935dff4e51b0d5462b149e139797319d73269838c85e558dcdf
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
    claim_sha256: a0c57659dd29c62cee3916687104037438a0d8f9e7026c904c8ad9030b0ba606
  - item: wi:60544
    at: '2026-12-06T04:54:59.907Z'
    before_sha256: e42f6ae3c8ab2563a2332d4215b1c10225872e143125fd6edb4457ca33849e8f
    category: execution
    rule: forward-ready-to-running
    from:
      lifecycle: active
      status: ready
      status_reason: recoverable
    to:
      lifecycle: active
      status: running
      status_reason: implementation
    claim_sha256: ca8c76c34435096515371b8cf254b21e9c978305305b1e0f156c464518669511
  - item: wi:60544
    at: '2026-12-06T06:48:48.419Z'
    before_sha256: 4e81ed164a53d3e5a3721492bbf02b3ca0b2e6d3547e333692ad5fe7af5d9449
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
    claim_sha256: ca8c76c34435096515371b8cf254b21e9c978305305b1e0f156c464518669511
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/146
      prId: 5660634464
      repoId: 1095948626
      source: pilot-readiness/wi60544-pr-base-recovery
      head: 661b02ff2756216926b98d46ce0933c9ea766d80
      target: staging
      base: 6b198b5c17acaf8b2e2c4e5209bc8da50be66c91
      inputs:
        - .changeset/pin-linked-recovery.md
        - backlog/60544-pin-linked-pr-base-for-work-recovery.md
        - backlog/records/record-wi60544-pr146-recovery-tests.md
        - cli/doc-vader.ts
        - lib/task/recover.ts
        - lib/work-management/frontmatter-lint.ts
        - lib/work-management/index.ts
        - lib/work/pull-request-scope.ts
        - tests/work-pr-scope.test.ts
      outputs:
        - backlog/60544-pin-linked-pr-base-for-work-recovery.md
      digest: 06023e4f799dd828b350a1e3aa2a6869802ae634e976a3147553c37cb3d5f0a1
---

## Goal

Recover against the verified published pull request, not default-branch history.

## Background

- WI60542 / PR138: default diff counted 1175; verified staging diff counted 10, excluding the mandatory Work Item.

## Tasks

- [x] Share pinned PR identity and Git changeset verification before claim mutation; carry the same base through coverage.

- [x] Exercise dry-run, real recovery and refusal paths in isolated fixtures.

## Acceptance Criteria

- [x] Dry and real plans cover exactly PR inputs plus mandatory outputs; all coverage checks use the verified base and retain ownership, rename and freshness gates.

- [x] Missing, ambiguous, dirty, wrong-branch or drifting PR evidence refuses before reclaim, acquisition or writes, regardless of force; unlinked behavior remains covered.

## Relationships

- `targets`: `work-item:60542` Note: Observed blocker; not a dependency on its completion.
