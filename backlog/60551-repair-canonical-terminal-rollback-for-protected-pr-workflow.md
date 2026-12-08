---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60551
title: Repair canonical terminal rollback for protected PR workflow
type: work-item
subtype: bug
lifecycle: active
status: completed
status_reason: completed
priority: high
links:
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/160
  evidence:
    - '[[record-wi-60551-validation]]'
    - '[[record-wi-60551-final-validation]]'
tags:
  - afk
  - bug
  - work-management
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60551
    at: '2026-12-08T05:26:30.301Z'
    before_sha256: 967f1e99069b796fdc5cfce8e1310a793f42209671eb9666eeb8907c870cff69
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
  - item: wi:60551
    at: '2026-12-08T05:26:40.830Z'
    before_sha256: b3d481cb34b0b57e34e53ad9d8ef42ce5af216f3d717d3493ea31ff557c61599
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
    claim_sha256: 5475303a76f7b77afbed6491b6e8a31d4808d2bec7e1335d228e259e10c9c9a8
  - item: wi:60551
    at: '2026-12-08T06:51:22.968Z'
    before_sha256: de8effd1fa1fdd72f8f28c56873e5950f4179aed30905f97fa264c81b1fe1fb2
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
    claim_sha256: 5475303a76f7b77afbed6491b6e8a31d4808d2bec7e1335d228e259e10c9c9a8
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/160
      prId: 5706394189
      repoId: 1095948626
      source: pilot-readiness/wi60551-terminal-rollback-repair
      head: 6037d49be459dec306633d8717f4d8dfae302e7f
      target: staging
      base: f69c777eb38a4af538907943679cba8b768823cd
      inputs:
        - .changeset/wi60551-terminal-rollback.md
        - backlog/60551-repair-canonical-terminal-rollback-for-protected-pr-workflow.md
        - backlog/audit/auditing-backlog-report.json
        - backlog/records/record-wi-60551-final-validation.md
        - backlog/records/record-wi-60551-validation.md
        - lib/work/set-state.ts
        - schemas/work-management/workflows/default/transition-profile.json
        - tests/work-set.test.ts
      outputs:
        - backlog/60551-repair-canonical-terminal-rollback-for-protected-pr-workflow.md
      digest: 040ce952bec8210acf5bbe9f5b91730f2e9ffd5a926a2eb09015d07d710d35f9
completed_date: '2026-12-08'
---

## Goal

Allow a claimed Work Item completed with the canonical completed reason to return to running for protected PR workflow repair without erasing historical receipts.

## Background

- A pre-merge completion can leave a Work Item terminal while its protected PR remains open.

- The canonical Work set command must record the rollback against current bytes and active claim, remove the terminal-only completed date, and preserve existing evidence.

## Tasks

- [x] Add a public dv wi set regression for completed/completed rollback to running/reverting-for-pr-workflow

- [x] Permit only that rollback in the transition policy and clear completed_date on nonterminal state

- [x] Validate the focused regression, governance checks, and independent review; protected merge remains required

## Acceptance Criteria

- [x] With an active claim, dv wi set records an execution receipt bound to the previous bytes and claim, preserves existing terminal receipts, and clears completed_date when completed/completed moves to running/reverting-for-pr-workflow

- [x] The normal dv wi set completed path still creates a terminal receipt with PR scope; legacy dv wi complete is not used for this workflow

- [x] Independent review and required CI validate the PR; protected merge remains required

## Relationships

- `part_of`: `work-item:60549`

## Scope

### Success Criteria

- Transition profile, canonical set-state behavior, and focused public CLI regression only

### Non-Goals

- Editing WI-60550 or PR #159

- Changing protected merge policy

- Altering historical receipts or Records

## Testing

### Strategy

Red-green public CLI regression through dv wi set, followed by focused and required governance validation.

### Scenarios

- Completed/completed rolls back only with an active claim and exact receipt chain

- Canonical completion retains terminal PR-scope behavior
