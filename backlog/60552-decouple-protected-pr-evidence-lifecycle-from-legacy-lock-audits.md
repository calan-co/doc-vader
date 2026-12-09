---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60552
title: Decouple protected PR evidence and lifecycle validation from legacy lock audits
type: work-item
subtype: task
lifecycle: active
status: completed
status_reason: completed
priority: high
completed_date: '2026-12-09'
links:
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/162
  evidence:
    - '[[record-wi60552-c2-final-1d8b3741]]'
tags:
  - afk
  - work-management
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60552
    at: '2026-12-08T17:06:52.891Z'
    before_sha256: af8bc04d9c7dcf327bcd94ffad06fb4eb5a2c87063e49b4fba3ded161c08275d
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
  - item: wi:60552
    at: '2026-12-09T01:34:26.508Z'
    before_sha256: bdc521931b7097c700271bbc2db06f282bfd675fc6f4b6f4bf11aaf466e2ad81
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
    claim_sha256: 5f073f4059fe780825187d5624bd91264d805bbd561e9c316dc4bd489bf42712
  - item: wi:60552
    at: '2026-12-09T02:21:09.925Z'
    before_sha256: 25b7238fbadeb50cf6bce34ae4ffa3b365c5d0554e19867f45672198e32ba1c7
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
    claim_sha256: 5f073f4059fe780825187d5624bd91264d805bbd561e9c316dc4bd489bf42712
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/162
      prId: 5724788718
      repoId: 1095948626
      source: pilot-readiness/wi60552-pr-evidence-lifecycle-execution
      head: c8d3d115c99870d4f243941b2e06f4923d3b1bb4
      target: staging
      base: dbcfbf0c9ad357197474dddcd8c23f1a205bbb9b
      inputs:
        - .changeset/decouple-protected-pr-scope-from-lock-audits.md
        - backlog/60552-decouple-protected-pr-evidence-lifecycle-from-legacy-lock-audits.md
        - backlog/records/record-wi60552-c2-final-1d8b3741.md
        - lib/task/record.ts
        - lib/task/recover.ts
        - lib/task/transition.ts
        - lib/work/pull-request-scope.ts
        - lib/work/set-state.ts
        - tests/task-command.test.ts
        - tests/work-pr-scope.test.ts
      outputs:
        - backlog/60552-decouple-protected-pr-evidence-lifecycle-from-legacy-lock-audits.md
      digest: f74e55adff75ab1c519a1017fa579edd2f508072ad1d429e607600340eaab7cd
---

## Goal

Make protected-PR scope, evidence linking, and canonical lifecycle validation rely on provider/base-head facts and claim audit lineage, not legacy path or scope lock authority.

## Background

- WI-60550 has merged as the first retirement cut for the unused claim-verification API.

- WI-60549 requires this C2 cut before legacy-lock migration/fencing (C3) and lock-surface removal (C4).

- Claims remain assignment, TTL, and audit lineage; protected GitHub merge remains the integration authority.

## Tasks

- [x] Add focused red regression coverage showing protected-PR scope, Record evidence linking, and canonical terminal validation do not require legacy path or scope lock audits.

- [x] Make the smallest C2-only validation change while retaining exact provider PR base/head verification, stale-write rejection, claim lineage, and existing historical evidence.

- [x] Run focused tests and required governance validation; obtain independent review and protected merge before C3 begins.

## Acceptance Criteria

- [x] A linked open protected PR is verified by exact provider base/head facts and still rejects stale, mismatched, or conflicting source state without consulting legacy path or scope lock authority.

- [x] Canonical Record linking and terminal state validation preserve claim audit lineage and historic evidence while no longer requiring legacy lock-audit coverage.

- [x] C2 does not perform legacy-lock migration, add a mixed-version fence, remove lock CLI/API/store/projection, or grant claims file-edit authority.

- [x] Focused regressions, independent review, and required CI validate this C2 cut; protected merge remains required before C3 starts.

## Relationships

- `part_of`: `work-item:60549`

- `depends_on`: `work-item:60550`

## Scope

### Success Criteria

- PR scope/evidence/lifecycle validation is independent of legacy path/scope lock audits.

- Provider verification, stale-write protection, claim lineage, and historical evidence preservation remain intact.

### Non-Goals

- Legacy lock migration or cleanup

- Mixed-version compatibility fence

- Lock CLI/API/runtime/projection removal

- Claim-gated file edit authority

- C3 or C4 implementation

## Testing

### Strategy

Red-green focused tests for decoupled PR scope, Record, and canonical lifecycle paths, followed by required repository validation.

### Scenarios

- Exact base/head provider verification remains fail-closed for stale or conflicting PR state.

- Evidence and terminal validation preserve historic receipts without legacy lock-audit coverage.

- No C3 migration/fence or C4 lock-surface behavior changes occur.
