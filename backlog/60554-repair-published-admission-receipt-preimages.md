---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60554
title: Repair published preimages for work-item admission receipts
type: work-item
subtype: bug
lifecycle: active
status: ready
status_reason: prioritized
priority: high
links:
  evidence:
    - '[[record-20261209-042206-60554]]'
tags:
  - afk
  - work-management
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60554
    at: '2026-12-09T04:10:04.826Z'
    before_sha256: fddd0de5702b540539b8f8783d15322241fc2cb449b09590279dcf58d07a975e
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

Ensure a canonical work-item admission receipt can be mechanically verified against a protected published draft preimage without altering historical receipts.

## Background

- WI-60553 receipt 4b68f854… records uncommitted draft bytes that were never published; its committed ready blob hashes to 3292fef1….

- PR #163 and its existing receipt remain immutable history; this repair is independent of C3/C4 implementation.

## Tasks

- [ ] Add red regression coverage for create/commit/transition admission preimage verification and the supported ready-to-draft rollback route.

- [ ] Implement the smallest canonical repair preserving historic receipts and hashes.

- [ ] Review and protect-merge the repair before applying R1/R2 to WI-60553.

## Acceptance Criteria

- [ ] Admissions can be verified from a protected published draft blob; historic unverifiable receipts are preserved unchanged.

- [ ] A supported ready-to-draft awaiting-approval rollback appends a receipt against the committed ready blob and a subsequent draft-to-ready receipt binds the protected rollback draft blob.

- [ ] No C3/C4 implementation, hash rewrite, direct runtime cleanup, or receipt mutation occurs.

## Relationships

- `depends_on`: `work-item:60539`

## Scope

### Success Criteria

- Canonical R1/R2 repair route with verifiable bytes.

### Non-Goals

- Editing historic receipt hashes

- C3 migration or C4 removal

## Testing

### Strategy

Public CLI receipt-chain regressions.

### Scenarios

- Published draft preimage hashes verify.

- R1/R2 hashes bind committed blobs.
