---
$schema: /frontmatter/document
id: adrpolicy-9016
title: Adopt path-scoped opt-in atomic policies
type: document
subtype: generic
status: ready
lifecycle: active
tags:
  - adr
  - architecture
  - policy
  - extensibility
  - work-management
links:
  reference:
    - '[[adr-005-entity-governance-primitive-model.md]]'
    - '[[adr-010-composable-evaluation-primitives.md]]'
    - '[[adr-015-integration-independent-work-execution-principles.md]]'
---

## Context and Problem Statement

Policy is currently distributed across global validation, document-type handling,
Work Item commands, and runtime behavior. That makes repository-specific
adoption coarse-grained: enabling one concern can unintentionally enforce
unrelated metadata, transition, template, schema, or claim behavior.

Doc-Vader needs one policy architecture that lets a project opt into small,
independently useful rules by path while returning deterministic, structured
results for humans and agents. The architecture must not require a Git,
worktree, forge, or hosted-runtime dependency.

## Decision

Doc-Vader adopts path-scoped, opt-in, atomic policies.

- A policy declaration selects one or more document paths and explicitly names
  the atomic policies that apply there. No path receives an optional policy
  merely because another path enabled it.
- An atomic policy owns one concern and produces standard findings. Initial
  policy families include metadata requirements (such as AFK and HITL),
  transition gates, templates, non-core schema validation, and claim
  requirements.
- A declaration may assign a notification level of `trace`, `info`, `warn`,
  `error`, or `critical` to the findings it enables. Notification severity is
  reported independently from a policy's declared blocking/gating disposition;
  changing visibility must not silently change mutation authority.
- Policy applicability, ordering, and conflict handling are deterministic.
  More-specific path declarations may add or configure policies but cannot
  implicitly disable an unrelated policy outside their scope.
- Core and expansion packs contribute policy definitions and finding contracts.
  Repository configuration selects them. Integrations may invoke policies and
  supply context, but do not become policy owners.
- Work Item behavior is expressed through the same policy mechanism. The Work
  expansion pack defines Work-specific policies; it does not make Git,
  worktree, pull-request, CI, or provider actions prerequisites of evaluation.

## Boundaries

This ADR does not define a central policy service, a branch/worktree workflow,
or a universal storage backend. It does not make path configuration a new
imperative scripting language. Policies remain declarative, individually
identified, and independently testable.

The exact configuration syntax, precedence rules for overlapping paths, and
migration schedule are implementation work. Existing global checks remain
compatible until a replacement path-scoped declaration has equivalent
coverage.

## Consequences

Repositories can adopt only the checks appropriate to a directory, document
family, or Work Item area. Expansion packs can add rules without adding global
side effects. Agents receive stable policy identifiers, applicability,
notification level, disposition, reason codes, and evidence in structured
results.

The migration must inventory existing global checks and preserve their current
coverage explicitly. Configuration and review-profile documentation must make
the difference between notification and blocking behavior clear.

## Validation

- Tests cover path matching, deterministic policy composition, atomic-policy
  isolation, notification-level mapping, and independent blocking disposition.
- Each migrated policy has a fixture proving both opted-in and non-opted-in
  behavior.
- CLI and API results identify the selected path declaration and atomic policy
  for every finding.
- Work Item transition, claim, template, metadata, and non-core schema checks
  migrate through the same contract rather than retaining bespoke gates.
