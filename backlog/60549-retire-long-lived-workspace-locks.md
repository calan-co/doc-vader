---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60549
title: Retire long-lived workspace locks in favor of protected PR integration
type: work-item
subtype: task
lifecycle: draft
status: draft
status_reason: awaiting-approval
priority: high
links:
  evidence:
    - '[[record-20261208-020118-60549]]'
tags:
  - hitl
$content_schema: schemas/work-management/content/work-item.json
---

## Goal

Publish the policy decision: a Doc-Vader claim records assignment, expiry and audit lineage, not permission to edit files. For this repository, GitHub decides integration at protected merge. Return a stale or conflicting PR to its agent to refresh and revalidate.

## Background

- Freeze the custodian/path transaction design in WI-60546 and the claim-holder edit exception in WI-60547. Neither is to ship. Keep their historical receipts and evidence; this decision does not release a claim, undo a transition or apply the exception.

- WI-60548 completed on PR #155. Its unfinalized runtime is a legacy gap, not work to repair or reconcile here.

## Tasks

- [ ] Write a successor to ADR-007 for workspace coordination and identify the repository policy and operator guidance it replaces. Distinguish path-selected validation policies from path locks: the former remain. Existing enforcement stays in effect until each replacement passes review.

- [ ] Specify three separate later cuts, in order: remove the unused claim-verification API after checking callers and exports; verify PR scope independently of lock audits; then remove long-lived repo/path/scope lock commands and runtime machinery with an explicit breaking migration. No source deletion in this item.

## Acceptance Criteria

- [ ] The decision names the authority for assignment, integration and runtime consistency. It keeps exact provider PR base/head verification, claim lineage and TTL, evidence, schemas and checklists. It retains short atomic runtime transactions and rejects stale writes rather than losing an accepted update.

- [ ] The migration explains what happens to existing claims, historical lock/audit evidence, retired commands and clients. It does not change branch protection, introduce substitute filesystem authority, or make a forge mandatory for all Doc-Vader consumers.

- [ ] Each later code cut needs an admitted scoped item, valid execution authority and an approved red-green test plan. Cover stale/conflicting PRs, exact base/head mismatch, concurrent stale updates, and preservation of historical evidence before deleting their old guards.

## Relationships

- `targets`: `work-item:60546` Note: Supersedes the lock-centric design, not the no-lost-update requirement.

- `targets`: `work-item:60547` Note: Supersedes the proposed lock-holder exception; do not apply its policy hunk.
