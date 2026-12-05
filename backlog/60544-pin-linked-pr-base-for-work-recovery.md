---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60544
title: Pin linked PR base for Work recovery
type: work-item
subtype: bug
lifecycle: draft
status: draft
status_reason: awaiting-approval
priority: high
links:
  evidence:
    - '[[record-20261205-065008-60544]]'
tags:
  - afk
  - runtime
  - recovery
$content_schema: schemas/work-management/content/work-item.json
---

## Goal

Recover against the verified published pull request, not default-branch history.

## Background

- WI60542 / PR138: default diff counted 1175; verified staging diff counted 10, excluding the mandatory Work Item.

## Tasks

- [ ] Share pinned PR identity and Git changeset verification before claim mutation; carry the same base through coverage.

- [ ] Exercise dry-run, real recovery and refusal paths in isolated fixtures.

## Acceptance Criteria

- [ ] Dry and real plans cover exactly PR inputs plus mandatory outputs; all coverage checks use the verified base and retain ownership, rename and freshness gates.

- [ ] Missing, ambiguous, dirty, wrong-branch or drifting PR evidence refuses before reclaim, acquisition or writes, regardless of force; unlinked behavior remains covered.

## Relationships

- `targets`: `work-item:60542` Note: Observed blocker; not a dependency on its completion.
