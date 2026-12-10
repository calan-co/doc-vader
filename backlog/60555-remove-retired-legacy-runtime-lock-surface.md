---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60555
title: Remove retired legacy runtime lock surface
type: work-item
subtype: task
lifecycle: active
status: running
status_reason: implementation
priority: high
links:
  evidence:
    - '[[record-20261209-203258-60555]]'
    - '[[record-wi60555-c4-final-a0c9450]]'
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/168
tags:
  - afk
  - work-management
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60555
    at: '2026-12-09T19:56:38.505Z'
    before_sha256: 20eb8ab4f921e693da1a4a5f801ebc961eca1bbf71619ca52cce7106d782aedc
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
---

## Goal

Remove the legacy path/scope lock CLI, APIs, store/projection surface, and claim-gated path authority after C3 retirement while preserving short atomic runtime operations and claim audit lineage.

## Background

- C1, C2, and C3 are protected-merged retirement cuts for WI-60549.

- C3 fenced and retired legacy path/scope lock rows; C4 is the final surface removal cut.

## Tasks

- [x] Add red public regressions that removed legacy lock commands/APIs/projections are unavailable while claim audit and atomic runtime operations remain.

- [x] Remove only retired legacy lock surface and claim-gated path authority.

- [x] Preserve the requirement that downstream closure remain gated on focused validation, independent review, required CI, and protected merge.

## Acceptance Criteria

- [x] Legacy path/scope lock CLI, API, store, and projection surfaces are removed without compatibility aliases.

- [x] Claims retain assignment, TTL, and audit lineage; short atomic runtime operations remain intact without path authority.

- [x] No speculative runtime redesign, broad migration, direct cleanup, or unrelated workflow change is included.

- [x] Downstream closure remains gated on focused validation, independent review, required CI, and protected merge.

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
