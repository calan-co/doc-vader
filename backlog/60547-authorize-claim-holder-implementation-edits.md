---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60547
title: Authorize direct implementation edits by the active claim holder
type: work-item
subtype: task
lifecycle: draft
status: draft
status_reason: awaiting-approval
priority: high
links:
  evidence:
    - '[[record-20261207-070317-60547]]'
tags:
  - afk
$content_schema: schemas/work-management/content/work-item.json
---

## Goal

Add one exception to the root AGENTS.md locked-path rule: only an active claim holder with explicit current-turn user authorization may directly edit its own active claim-locked implementation output paths.

## Tasks

- [ ] Add the authorized one-line exception immediately after the existing locked-path prohibition in the root AGENTS.md. Keep the existing rule for every other writer and path.

- [ ] Validate the precise policy diff, document lint, and review evidence at the candidate head. Record the actual policy PR, approval and validation through the governed Work Item lifecycle.

## Acceptance Criteria

- [ ] The exception requires all four conditions: explicit current-turn user authorization, active claim holder, its own active path lock, and an implementation output. It does not permit edits to other locked paths or a checkout or rebase that changes locked files.

- [ ] Lifecycle, validation, review and merge gates remain mandatory. The only policy change is that single AGENTS.md bullet; any companion changes are confined to this Work Item and its genuine tracking evidence.

## Relationships

- `depends_on`: `work-item:60539`
