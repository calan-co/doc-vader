---
type: 'work-item'
$schema: 'schemas/work-management/frontmatter/work-item.json'
$content_schema: 'schemas/work-management/content/work-item.json'
lifecycle: 'draft'
status: 'draft'
status_reason: 'awaiting-approval'
id: 'wi-60555'
title: 'Remove retired legacy runtime lock surface'
subtype: 'task'
priority: 'high'
tags:
  - 'afk'
  - 'work-management'
---

## Goal

Remove the legacy path/scope lock CLI, APIs, store/projection surface, and claim-gated path authority after C3 retirement while preserving short atomic runtime operations and claim audit lineage.

## Background

- C1, C2, and C3 are protected-merged retirement cuts for WI-60549.

- C3 fenced and retired legacy path/scope lock rows; C4 is the final surface removal cut.

## Tasks

- [ ] Add red public regressions that removed legacy lock commands/APIs/projections are unavailable while claim audit and atomic runtime operations remain.

- [ ] Remove only retired legacy lock surface and claim-gated path authority.

- [ ] Validate, review, and protected-merge C4 before downstream closure.

## Acceptance Criteria

- [ ] Legacy path/scope lock CLI, API, store, and projection surfaces are removed without compatibility aliases.

- [ ] Claims retain assignment, TTL, and audit lineage; short atomic runtime operations remain intact without path authority.

- [ ] No speculative runtime redesign, broad migration, direct cleanup, or unrelated workflow change is included.

- [ ] Focused regressions, independent review, required CI, and protected merge validate C4 before downstream closure.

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
