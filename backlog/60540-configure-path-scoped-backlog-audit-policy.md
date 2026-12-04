---
type: 'work-item'
$schema: 'schemas/work-management/frontmatter/work-item.json'
$content_schema: 'schemas/work-management/content/work-item.json'
lifecycle: 'draft'
status: 'draft'
status_reason: 'awaiting-approval'
id: 'wi-60540'
title: 'Configure path-scoped backlog audit policy'
subtype: 'task'
priority: 'high'
tags:
  - 'afk'
links:
  depends_on:
    - '[[60539-set-canonical-work-item-state]]'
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
