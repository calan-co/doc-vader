---
$schema: schemas/work-management/frontmatter/work-item.json
id: work-item:work-package-store-contract
title: Define the Work package store and mutation contract
summary: Define the storage-agnostic Work package seam, default local Markdown behavior, capability reporting, and migration requirements for canonical Work Item authority.
type: work-item
subtype: spike
lifecycle: draft
status: draft
status_reason: awaiting-approval
priority: high
links:
  reference:
    - '[[../docs/architecture/decisions/adr-009-storage-and-format-seams]]'
    - '[[../docs/architecture/decisions/adr-015-integration-independent-work-execution-principles]]'
  evidence:
    - '[[record-20261204-051545-work-package-store-contract]]'
tags:
  - architecture
  - work-management
  - storage
  - hitl
$content_schema: schemas/work-management/content/work-item.json
---

## Goal

Specify the smallest Work-package persistence contract that keeps standalone Markdown use zero-configuration while allowing Git-, SQLite-, and hosted-backed authorities without changing Work commands.

## Tasks

- [ ] Inventory every current Work Item filesystem, Git, SQLite, and provider assumption.

- [ ] Define identity, human reference, revision, conditional mutation, history, and capability semantics at the Work-package boundary.

- [ ] Specify the local Markdown adapter and the upgrade path to integration-provided and hosted authorities.

- [ ] Publish a compatibility and migration plan for existing backlog documents and command consumers.

## Deliverables

- Accepted store/mutation contract and capability vocabulary.

- Local adapter behavior and migration plan.

## Acceptance Criteria

- [ ] The contract contains no Git, branch, worktree, pull-request, or vendor-specific operation.

- [ ] A standalone local project can use Markdown Work Items with no service configuration.

- [ ] An integration or hosted provider can supply stronger identity, revision, and concurrency authority without changing Work semantics.

## Relationships

- `part_of`: `work-item:integration-independent-work-and-policy-architecture` Note: Defines the Work-package storage seam for the parent architecture initiative.
