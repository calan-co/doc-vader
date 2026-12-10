---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60540
title: Configure path-scoped backlog audit policy
type: work-item
subtype: task
lifecycle: active
status: running
status_reason: implementation
priority: high
links:
  depends_on:
    - '[[60539-set-canonical-work-item-state]]'
  evidence:
    - '[[record-20261204-044321-60540]]'
    - '[[record-wi-60540-integrated-validation]]'
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/169
tags:
  - afk
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60540
    at: '2026-12-04T04:47:13.939Z'
    before_sha256: 99b27ca0e9c1d6a0062240738d97b2b3c7145595aaa95faec3076c32f1e3034c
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

Let repositories configure how backlog validation treats independent roots and archived items by path, without changing the default audit result.

## Tasks

- [ ] Define path rules in the backlog validation profile, including how paths are resolved and which rule wins when two match.

- [ ] Apply the selected rule to audit findings and exit status while keeping archived targets available for link resolution.

- [ ] Document the default and a stricter path rule; test both against the same backlog fixture.

## Acceptance Criteria

- [ ] Without a path override, an active item with no inbound links does not fail the warning gate, and a link to an archived item still resolves without auditing its contents.

- [ ] A stricter rule reports a violation in the matching directory and fails at the configured threshold; the same condition in an unmatched sibling retains its default result.

- [ ] An invalid rule produces a configuration error rather than silently weakening the gate.

## Relationships

- `depends_on`: `work-item:60539`
