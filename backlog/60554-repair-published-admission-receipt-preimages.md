---
type: 'work-item'
$schema: 'schemas/work-management/frontmatter/work-item.json'
$content_schema: 'schemas/work-management/content/work-item.json'
lifecycle: 'draft'
status: 'draft'
status_reason: 'awaiting-approval'
id: 'wi-60554'
title: 'Repair published preimages for work-item admission receipts'
subtype: 'bug'
priority: 'high'
tags:
  - 'afk'
  - 'work-management'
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
