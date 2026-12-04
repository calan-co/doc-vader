---
$schema: schemas/work-management/frontmatter/work-item.json
id: work-item:integration-independent-work-and-policy-architecture
title: Align Work package and policy architecture with integration boundaries
summary: Capture and deliver the agreed Work-package/store seam, legacy integration migration, and path-scoped atomic-policy direction.
type: work-item
subtype: epic
lifecycle: draft
status: draft
status_reason: awaiting-approval
priority: high
links:
  reference:
    - '[[../docs/architecture/decisions/adr-015-integration-independent-work-execution-principles]]'
    - '[[../docs/architecture/decisions/adr-016-path-scoped-atomic-policy-architecture]]'
  evidence:
    - '[[record-20261204-051545-integration-independent-work-and-policy-architecture]]'
tags:
  - architecture
  - work-management
  - policy
  - hitl
$content_schema: schemas/work-management/content/work-item.json
---

## Goal

Deliver the architecture changes needed for a storage-agnostic Work expansion pack, external process integrations, and path-scoped opt-in atomic policies.

## Background

- Work Items belong to the Work expansion pack, not Doc-Vader core.

- Branch, worktree, pull-request, CI, and agent orchestration remain external integrations.

- The current Git/SQLite/Sandcastle task implementation needs an explicit migration path rather than deeper coupling.

## Tasks

- [ ] Define the Work-pack storage and mutation contract with local and hosted migration requirements.

- [ ] Extract legacy Git/Sandcastle task orchestration behind an external integration boundary.

- [ ] Adopt the path-scoped atomic-policy architecture after its ADR is accepted.

## Deliverables

- Accepted Work-pack/store and integration migration design.

- Accepted path-scoped atomic-policy ADR and phased implementation plan.

## Acceptance Criteria

- [ ] No Work-pack command provisions or assumes Git branches, worktrees, pull requests, or a specific runtime backend.

- [ ] The current implementation has a tracked compatibility and extraction path.

- [ ] Atomic policies can be independently selected by path and configured with a notification level.

## Relationships

- `includes`: `work-item:work-package-store-contract` Note: Defines the portable Work-pack storage and mutation seam.

- `includes`: `work-item:externalize-legacy-work-orchestration` Note: Migrates the current Git/Sandcastle-specific behavior.

- `includes`: `work-item:path-scoped-atomic-policy-architecture` Note: Defines and adopts atomic policy composition.
