---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60542
title: Align formal dependency readiness and status
type: work-item
subtype: bug
lifecycle: active
status: completed
status_reason: completed
priority: high
completed_date: '2026-12-06'
links:
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/138
  reference:
    - '[[../docs/architecture/decisions/adr-008-work-item-governance-kernel]]'
    - '[[record-20261204-105806-60542]]'
  evidence:
    - '[[record-20261206-092929-60542]]'
tags:
  - afk
  - bug
  - work-management
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60542
    at: '2026-12-04T13:38:26.520Z'
    before_sha256: a24bf999978b1064d102820d2e48b4088b4b8ad3eea590c8a516b3b23486a077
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
  - item: wi:60542
    at: '2026-12-04T18:49:30.163Z'
    before_sha256: 173e5884d8f6dd66c156c3d40575112a0215505112d60b22b2b48a551c1f7ba5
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
    claim_sha256: 3e85a8fb7f4ab1e7d62383aaeaeed28ef3c6668c56095d6a6e8cb1510becc3df
  - item: wi:60542
    at: '2026-12-06T09:10:04.749Z'
    before_sha256: 48d6e077703557d4e88e53b1d8c18f79a3b7e9b456b36ddf8794babaca6a8353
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
    claim_sha256: 275f81a6fb27e8303ba81a199a78e92706f1c63476d220c217f627ebc7d9ec5c
  - item: wi:60542
    at: '2026-12-06T09:42:48.313Z'
    before_sha256: 92cf88a071463c1ed621aadb0e92916bed91416b3332cf7b2de2e644e507aa56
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
    claim_sha256: 275f81a6fb27e8303ba81a199a78e92706f1c63476d220c217f627ebc7d9ec5c
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/138
      prId: 5640968258
      repoId: 1095948626
      source: pilot-readiness/e4-dependency-resolver-repair
      head: 5fa7959ea0bbef88b31674bc1926c88c432b46fc
      target: staging
      base: 45523d43f038567efbb89aae4656ae6cdd4d90aa
      inputs:
        - .changeset/typed-work-dependency-readiness.md
        - backlog/60542-align-formal-dependency-readiness-and-status.md
        - backlog/records/record-20261206-092929-60542.md
        - lib/task/dependencies.ts
        - lib/task/model.ts
        - lib/task/ready.ts
        - lib/task/status.ts
        - lib/work/list.ts
        - lib/work/projection.ts
        - lib/work/wiki-link.ts
        - tests/task-command.test.ts
        - tests/work-list.test.ts
      outputs:
        - backlog/60542-align-formal-dependency-readiness-and-status.md
      digest: 3cd36190cc7477ea51442b2b8df508a9ad52ee2f29814ca82e2e42978e447049
---

## Goal

Make dv work ready and dv work status agree on whether each authored formal dependency is satisfied, without treating an unresolved target as ready.

## Background

- Observed on staging: wi-60540 names completed wi-60539 both by frontmatter wikilink and by a body depends_on edge to `work-item:60539`. The ready selector excludes wi-60540 with dependency_state_unknown; status reports dependencies satisfied and runtime ready despite an unresolved formal graph diagnostic. This blocks normal selection.

- To reproduce on affected staging with no conflicting runtime claim: compare `dv work ready --json` (wi-60540 exclusion) with `dv work status wi-60540 --json` (validation.dependenciesSatisfied, runtime.markdownReady and graph diagnostics). For controls use an isolated ready AFK item with a body-only typed dependency on a running or absent target.

- Root cause: projection looks up the Markdown-wrapped typed endpoint as a document alias instead of canonical Work Item identity. Ready evaluates body and frontmatter dependency inputs, but the status model computes governance facts from frontmatter links alone.

## Tasks

- [x] Verify the built CLI regression for completed, running and absent targets against the affected base and the repair.

- [x] Verify canonical endpoint resolution and shared dependency facts without losing authored relationship provenance or wikilink support.

## Acceptance Criteria

- [x] Given an otherwise selectable AFK item and a completed target referenced by both typed body edge and path wikilink, ready includes the item with one known, satisfied dependency; status reports dependencies satisfied and runtime ready, retains both authored relationships and has no unresolved diagnostic.

- [x] With a body-only typed dependency on a running target, ready excludes with dependency_blocked and status reports dependencies unsatisfied and runtime not ready; the graph resolves the target.

- [x] With the target absent, ready excludes with dependency_state_unknown and status reports dependencies unsatisfied and runtime not ready; the formal unresolved-target diagnostic retains the original target. The persisted item status remains ready in all three controls.

## Relationships

- `targets`: `work-item:60368`
