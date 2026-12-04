---
$schema: /frontmatter/document
id: adrworke-1786
title: Preserve integration-independent Work execution principles
type: document
subtype: generic
status: ready
lifecycle: active
tags:
  - adr
  - architecture
  - work-management
  - runtime
  - selection
links:
  reference:
    - '[[adr-006-task-command-surface-work-item-canonical-model.md]]'
    - '[[adr-007-local-runtime-authority-git-sqlite.md]]'
    - '[[adr-008-work-item-governance-kernel.md]]'
    - '[[adr-009-storage-and-format-seams.md]]'
    - '[[adr-014-publisher-owned-work-selection-contract.md]]'
    - '[[adr-016-path-scoped-atomic-policy-architecture.md]]'
    - '[[../../how-to/implementation-plans/doc-vader-sandcastle-ready-work-cli-prd.md]]'
---

## Context and Problem Statement

The retired Sandcastle planning artifact established Work selection and execution
principles that apply to every current and future consumer. Its adapter-specific
commands, prompts, and smoke tests are historical; the underlying authority,
selection, customization, and recovery rules remain necessary.

## Ubiquitous Language

- **Entity Governance**: the architecture for applying common identity, policy,
  validation, lifecycle, and evidence rules to entities and artifacts.
- **Artifact**: a schema-backed persisted unit. **Work** is an expansion-pack
  domain family; a **Work Item** is its canonical entity, not a Doc-Vader core
  primitive.
- **Task**, **Work Command Surface**, and **Task Projection**: consumer-facing
  command vocabulary or views over Work Items and runtime state, never a second
  entity or lifecycle model.
- **Runtime Authority**: the configured authority for execution state. A
  **Runtime Entity** is its governed execution-state record: a **Claim**
  reserves work, a **Lock** protects a mutation scope, and an **Execution Log**
  records execution evidence. Git and SQLite are integration choices, not
  universal Work semantics.
- **ScopeRef**: the canonical reference to a bounded authority surface.
- **Storage Adapter** and **Format Adapter**: respectively the persistence and
  serialization/canonicalization seams for governed data.
- **Gate**, **Finding**, **Record**, and **Review Profile**: respectively a
  fail-closed decision point, a check outcome, append-only supporting evidence,
  and a configured selection of checks and reporting expectations.
- **Selectable Work**: a deterministically validated candidate that may be
  actioned after revalidation. **Horizon Context** is non-actionable dependency
  and sequencing information returned to improve planning.

## Decision

- Work Item remains canonical within the Work expansion pack. Command
  surfaces, prompts, and consumer adapters are projections over the Work Item
  Governance Kernel and configured runtime state; they do not define lifecycle,
  dependency, evidence, readiness, or closure rules. Compatibility aliases have
  explicit expiry and cannot become a second model.
- The Work pack is storage- and integration-independent. It consumes configured
  persistence and runtime authority through declared contracts; a standalone
  local Markdown configuration is the low-overhead default. Identity, revision,
  concurrency, and history strength are capabilities of the configured
  authority, not Git or SQLite assumptions in Work semantics.
- Branch, worktree, pull-request, CI, forge, and agent-process provisioning are
  external integration responsibilities. An integration may prepare a workspace
  and invoke native Work commands, but no Doc-Vader expansion pack provisions or
  requires those facilities.
- Work progress is graph-native: relationships, dependency state, ScopeRefs,
  records, and runtime findings express agent progress. Markdown checkboxes are
  optional repository-format presentation, not a core progress protocol.
- Selection policy is deterministic and independent of rendering. Actionable
  candidates are distinct from read-only horizon context; a candidate is
  revalidated immediately before a claim or other guarded effect.
- Repository-specific transition and presentation mutations belong behind a
  repository-owned script, storage contract, or external integration. The Work
  pack retains canonical transition validation and evidence requirements.
- Policy is path-scoped, opt-in, and atomic as defined by ADR-016. Work-specific
  metadata, transition, template, schema, and claim requirements contribute to
  that shared policy system rather than becoming implicit global behavior.
- Generated prompts and other consumer guidance are render artifacts of the
  current contract, never a second hand-maintained source of workflow rules.
- Automation-oriented plans retain structured canonical content with rendered
  human views. Current ADR and how-to guidance supersedes historical backlog
  and planning records as implementation instruction.
- Interrupted work is classified and recovered through the runtime authority
  before new execution. Validate complete selection-to-recovery flows at the
  CLI or integration seam.

## Boundaries

This decision does not prescribe a storage backend, consumer adapter, public
command alias, identifier format, or filter syntax. It does not provision
branches, worktrees, pull requests, or runtime services.

It does not adopt an external tool's dotted identifier scheme or add a
checkbox-specific core mutation command. The Work-pack store contract and the
migration of the current Git/SQLite/Sandcastle implementation are follow-up
work, not implicit decisions in this ADR.

## Consequences

Consumers and integrations can remain thin while retaining authoritative
selection and recovery. Repositories can customize their workflow, storage, and
process integrations without forking Work semantics. Planning context improves
sequencing without making blocked, claimed, HITL, or otherwise unsafe work
actionable.

## Validation

- Work-package tests prove transition and evidence semantics against a supplied
  storage/runtime contract without Git or provider dependencies.
- Integration tests prove Git, SQLite, forge, workspace, and recovery behavior
  at the owning integration seam.
- End-to-end tests cover selection, revalidation, claim, lock, record,
  transition, release, and interrupted-state recovery where an integration
  composes those operations.
- Policy tests prove that Work-specific requirements are selected only by their
  configured path-scoped atomic policies.
