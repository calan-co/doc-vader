---
type: 'work-item'
$schema: 'schemas/work-management/frontmatter/work-item.json'
$content_schema: 'schemas/work-management/content/work-item.json'
lifecycle: 'draft'
status: 'draft'
status_reason: 'awaiting-approval'
id: 'wi-60556'
title: 'Restore CI test parity to the pre-push hook'
subtype: 'task'
priority: 'medium'
tags:
  - 'afk'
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

- `depends_on`: `work-item:60555` Note: Keep hook parity work separate from active C4 lock-removal implementation.

## Notes

- Created after PR #168 CI caught a stale dv lock expectation that the configured pre-push policy checks did not execute.
