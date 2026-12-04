---
type: 'work-item'
$schema: 'schemas/work-management/frontmatter/work-item.json'
$content_schema: 'schemas/work-management/content/work-item.json'
lifecycle: 'draft'
status: 'draft'
status_reason: 'awaiting-approval'
id: 'wi-60541'
title: 'Author schema-aware Work Item metadata'
subtype: 'feature'
priority: 'high'
tags:
  - 'work-management'
  - 'afk'
links:
  reference:
    - '[[work-package-store-contract]]'
    - '[[60539-set-canonical-work-item-state]]'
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
