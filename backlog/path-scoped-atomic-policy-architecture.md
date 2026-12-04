---
type: 'work-item'
$schema: 'schemas/work-management/frontmatter/work-item.json'
$content_schema: 'schemas/work-management/content/work-item.json'
lifecycle: 'draft'
status: 'draft'
status_reason: 'awaiting-approval'
id: 'work-item:path-scoped-atomic-policy-architecture'
title: 'Adopt path-scoped atomic policy architecture'
summary: 'Implement the ADR-016 policy model so repositories opt into independently testable policies by path with explicit notification and blocking behavior.'
subtype: 'feature'
priority: 'high'
tags:
  - 'architecture'
  - 'policy'
  - 'validation'
  - 'hitl'
links:
  reference:
    - '[[../docs/architecture/decisions/adr-010-composable-evaluation-primitives]]'
    - '[[../docs/architecture/decisions/adr-016-path-scoped-atomic-policy-architecture]]'
---

## Goal

Replace coarse global policy coupling with deterministic path-scoped declarations that compose atomic policies and emit structured findings for people and agents.

## Tasks

- [ ] Define the configuration schema and deterministic path-selection and precedence rules.

- [ ] Implement atomic-policy registration, finding metadata, notification-level mapping, and independent gating disposition.

- [ ] Migrate metadata, AFK/HITL, transition, template, non-core schema, and claim requirements as separate policies.

- [ ] Inventory and migrate current global checks with opted-in and non-opted-in fixtures.

## Deliverables

- Path-scoped policy configuration and resolver.

- Atomic policy implementations and migration inventory.

- Agent-consumable policy findings with stable identifiers and evidence.

## Acceptance Criteria

- [ ] Policies are independently selectable by path and do not cause global side effects outside configured scope.

- [ ] Every finding reports its path declaration, policy identifier, notification level, disposition, reason code, and evidence.

- [ ] Changing notification visibility does not change transition or mutation authority.

- [ ] Existing policy coverage is preserved explicitly through migrated declarations or documented deprecation.

## Relationships

- `part_of`: `work-item:integration-independent-work-and-policy-architecture` Note: Implements the atomic policy direction within the parent architecture initiative.
