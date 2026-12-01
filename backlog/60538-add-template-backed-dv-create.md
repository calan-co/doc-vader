---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60538
title: Add Template Backed DV Create
summary: Add a minimal schema and template backed document creation primitive with a Work Item convenience alias.
type: work-item
subtype: task
lifecycle: draft
status: draft
status_reason: awaiting-approval
priority: critical
tags:
  - cli
  - governance
  - work-management
---

## Goal

Provide `dv create` as the one canonical, template-backed creation primitive,
and `dv work create` as its Work Item convenience alias. This bootstrap Work
Item is template-authored because neither command exists yet; it is validated
through the current `dv` backlog gates and creates no other Work Item.

## Scope

- Named-template, schema-valid document creation in a declared project root.
- A Work Item alias that delegates to the same primitive.
- Stable machine-readable created ID/path and collision responses.
- Default new Work Items to `lifecycle: draft`, `status: draft`, and
  `status_reason: awaiting-approval`.

## Non-Goals

- Global ID allocation, cross-repository scanning, claims, locks, lifecycle
  transitions, or implicit status promotion.
- A generic scaffolding framework or automatic creation of lifecycle
  remediation items.

## Tasks

- [ ] Confirm public CLI seams and creation request contract.
- [ ] Add focused failing CLI tests for valid creation, collisions, invalid
      template input, and no partial file on failure.
- [ ] Implement the smallest template/schema-backed primitive.
- [ ] Add `dv work create` as a delegation-only alias.
- [ ] Validate focused and broad CLI/backlog suites and obtain independent
      exact-head review.

## Acceptance Criteria

- [ ] `dv create` creates only documents that satisfy the selected template and
      schema.
- [ ] `dv work create` delegates to `dv create` without divergent behavior.
- [ ] Existing ID/path collisions fail with a stable machine-readable result
      and do not overwrite files.
- [ ] Invalid inputs leave no partial file or directory.
- [ ] New Work Items have the declared draft defaults and require separate
      lifecycle transitions.
- [ ] Focused and full validation plus independent review pass.

## Relationships

- `blocks`: `A Passive YAML Parsing`, `B Non-Destructive Recovery`, `C Exact SQLite Mutation Authority`, `D Git Audit Tri-State`, and all later lifecycle remediation work items to be proposed individually after F0 review.

## Draft Execution Plan

1. Complete and independently review this bootstrap primitive.
2. Use it to materialize the approved lifecycle items one at a time, with live
   collision checks immediately before each creation.
3. Refine, validate, and independently review each item before advancing to
   its dependency successor.
4. Keep the unverified recovery-lock defect separate until its canonical
   allocation and fixture authorization are supplied.
