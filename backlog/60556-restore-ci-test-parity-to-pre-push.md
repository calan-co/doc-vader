---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60556
title: Restore CI test parity to the pre-push hook
type: work-item
subtype: task
lifecycle: active
status: running
status_reason: implementation
priority: medium
links:
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/171
  evidence:
    - '[[record-wi60556-final-ca34dabe]]'
tags:
  - afk
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60556
    at: '2026-12-11T06:15:52.545Z'
    before_sha256: 49d4e7d13ae0bc277502df61e08eb68ba82133eb1117c6261cf259ea862f6b10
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
  - item: wi:60556
    at: '2026-12-11T06:16:04.120Z'
    before_sha256: 39a169ddd46da2ee1df459a90310a952a8108aa80809975c7bc50770a8924104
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
    claim_sha256: 19ab31f8c0a6173dba0eda6ec4ab24b6522aca8f6bc30150ff23f9ab186ce215
---

## Goal

Make the pre-push hook run a bounded representative test check so stale public CLI contract expectations fail before push while retaining fast policy checks.

## Tasks

- [ ] Measure existing pre-push duration and select a deterministic bounded test command or affected-test strategy that catches removed-command contract regressions.

- [ ] Add the selected test check after existing schema, changeset, and work-item policy checks with clear failure output.

- [ ] Add hook-level regressions for a stale removed-command expectation and a passing representative change.

## Acceptance Criteria

- [ ] A stale test expecting a removed public CLI command to succeed causes pre-push to fail before push.

- [ ] The hook retains existing policy checks and documents a bounded test-selection and timing policy.

- [ ] Regressions prove both failing stale-contract and passing representative paths.

## Relationships

- `depends_on`: `work-item:60555`

## Notes

- Created after PR #168 CI caught a stale dv lock expectation that the configured pre-push policy checks did not execute.
