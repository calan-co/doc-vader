---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60541
title: Author schema-aware Work Item metadata
type: work-item
subtype: feature
lifecycle: active
status: running
status_reason: implementation
priority: high
links:
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/148
  reference:
    - '[[work-package-store-contract]]'
    - '[[60539-set-canonical-work-item-state]]'
  evidence:
    - '[[record-20261205-054836-60541]]'
tags:
  - work-management
  - afk
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60541
    at: '2026-12-06T10:13:08.839Z'
    before_sha256: f43fa396b5d8a482364333f37f489ede2a068b3a3dac1d73754ea673fe69ccae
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
  - item: wi:60541
    at: '2026-12-06T10:30:21.752Z'
    before_sha256: 73cc9501f3e7ee936c1f66b75787db6c44579e22edf6757249241d007fa4319b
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
    claim_sha256: cf6f2a3d793e71c9b8f9625eb10a125656131964acb00f88bfdd987084b9d3b4
  - item: wi:60541
    at: '2026-12-06T22:29:56.247Z'
    before_sha256: dc7470876c8532e79da23fc56827a76997f3c3c922b7b82085a53e8e266d6f12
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
    claim_sha256: 3ed945b828a1dae8beb6c749528183bc24d8cd32d82661d86adc74561af76567
---

## Goal

Let an authorized Work writer patch typed frontmatter without hand-editing a Work Item or granting transition authority.

## Tasks

- [ ] Define and test schema-aware add, replace and remove operations for strings, arrays and objects.

- [ ] Commit each validated batch and its metadata receipt atomically under the owning claim and all output locks.

- [ ] Document generic CLI examples and test PR association, evidence, dates, tags and protected paths against existing completion consumers.

## Acceptance Criteria

- [ ] One Work command edits links.pull_requests, links.evidence, completed_date, tags and schema-authorized object values; no forge call or dedicated PR command is needed.

- [ ] Schema, protected-path, stale-revision, claim and output-lock failures make no canonical change; a verified success preserves body and appends one token-free receipt. A post-commit verification fault is distinguishable.

- [ ] Patch cannot change workflow state, runtime authority, identity or receipts, impersonate a Record, or bypass pinned PR and evidence validation for completion.

## Relationships

- `part_of`: `work-item:integration-independent-work-and-policy-architecture` Note: Implements bounded metadata authoring aligned with the Work-package store contract.
