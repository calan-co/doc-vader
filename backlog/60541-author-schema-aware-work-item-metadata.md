---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60541
title: Author schema-aware Work Item metadata
type: work-item
subtype: feature
lifecycle: active
status: ready
status_reason: prioritized
priority: high
links:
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
