---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60538
title: Add Template Backed DV Create
summary: Add a minimal schema and template backed document creation primitive with a Work Item convenience alias.
type: work-item
subtype: task
lifecycle: active
status: completed
status_reason: completed
priority: critical
completed_date: '2026-12-02'
links:
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/133
  evidence:
    - https://github.com/calan-co/doc-vader/commit/93d9defe80a59099581a5ee1c14be0d422ed3053
    - https://github.com/calan-co/doc-vader/actions/runs/46987851691/job/143846567799
    - '[[record-20261203-034222-60538]]'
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

- [x] Confirm public CLI seams and creation request contract.
- [x] Add focused failing CLI tests for valid creation, collisions, invalid
      template input, and no partial file on failure.
- [x] Implement the smallest template/schema-backed primitive.
- [x] Add `dv work create` as a delegation-only alias.
- [x] Validate focused and broad CLI/backlog suites and obtain independent
      exact-head review.

## Acceptance Criteria

- [x] `dv create` creates only documents that satisfy the selected template and
      schema.
- [x] `dv work create` delegates to `dv create` without divergent behavior.
- [x] Existing ID/path collisions fail with a stable machine-readable result
      and do not overwrite files.
- [x] Invalid inputs leave no partial file or directory.
- [x] New Work Items have the declared draft defaults and require separate
      lifecycle transitions.
- [x] Focused and full validation plus independent review pass.

## Draft Execution Plan

1. Complete and independently review this bootstrap primitive.
2. Use it to materialize the approved lifecycle items one at a time, with live
   collision checks immediately before each creation.
3. Refine, validate, and independently review each item before advancing to
   its dependency successor.
4. Keep the unverified recovery-lock defect separate until its canonical
   allocation and fixture authorization are supplied.

## Notes

- 2026-12-02: The user authorized a manual transition for this item only:
  PR #133 requires completion before the planned `dv work set` command exists.
  The evidence links identify the implementation and the passing Node 24 Ubuntu
  test job at `a84cf0da`. Node 22 Ubuntu timed out at that head. PR #133 still
  requires passing checks and independent review of its exact head before merge.
