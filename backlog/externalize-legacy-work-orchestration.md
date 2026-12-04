---
$schema: schemas/work-management/frontmatter/work-item.json
id: work-item:externalize-legacy-work-orchestration
title: Externalize legacy Git and Sandcastle Work orchestration
summary: Move current task-specific Git, worktree, SQLite runtime, and Sandcastle assumptions behind an external integration boundary while preserving explicit compatibility.
type: work-item
subtype: feature
lifecycle: draft
status: draft
status_reason: awaiting-approval
priority: high
links:
  reference:
    - '[[../docs/architecture/decisions/adr-006-task-command-surface-work-item-canonical-model]]'
    - '[[../docs/architecture/decisions/adr-007-local-runtime-authority-git-sqlite]]'
    - '[[../docs/architecture/decisions/adr-015-integration-independent-work-execution-principles]]'
  evidence:
    - '[[record-20261204-051544-externalize-legacy-work-orchestration]]'
tags:
  - architecture
  - migration
  - integration
  - work-management
  - hitl
$content_schema: schemas/work-management/content/work-item.json
---

## Goal

Extract legacy task orchestration so the Work package remains independent of Git worktrees, branch naming, pull requests, CI, and a SQLite runtime implementation.

## Tasks

- [ ] Inventory commands, imports, configuration, tests, and documentation coupled to Git, Sandcastle, SQLite runtime authority, and forge providers.

- [ ] Define the external integration contract and compatibility behavior for existing task command consumers.

- [ ] Move orchestration behavior to the owning integration without changing Work Item transition semantics.

- [ ] Deprecate or remove legacy core command paths only after parity and migration validation.

## Deliverables

- As-is coupling inventory and phased migration plan.

- External integration contract and compatibility matrix.

- Validated extraction of legacy orchestration behavior.

## Acceptance Criteria

- [ ] The Work package can operate against a supplied storage/workspace context without executing Git or forge commands.

- [ ] Branch, worktree, PR, CI, and agent-process provisioning are owned by an external integration.

- [ ] Existing consumers have a documented migration path and no silent behavior change.

## Relationships

- `part_of`: `work-item:integration-independent-work-and-policy-architecture` Note: Tracks the as-is migration required by the parent architecture initiative.

- `depends_on`: `work-item:work-package-store-contract` Note: The portable Work-package contract must be defined before extraction.
