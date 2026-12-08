---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60549
title: Retire long-lived workspace locks in favor of protected PR integration
type: work-item
subtype: task
lifecycle: active
status: ready
status_reason: prioritized
priority: high
links:
  evidence:
    - '[[record-20261208-020118-60549]]'
tags:
  - hitl
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60549
    at: '2026-12-08T02:50:58.137Z'
    before_sha256: 342fe8f1e474c2954a7d1fd8cb07fae047b6272e2fa55464f9bb5a8509e21dae
    category: admission
    rule: forward-draft-to-ready
    from:
      lifecycle: draft
      status: draft
      status_reason: awaiting-approval
    to:
      lifecycle: active
      status: ready
      status_reason: prioritized
---

## Goal

Publish the policy decision: a Doc-Vader claim records assignment, expiry and audit lineage, not permission to edit files. For this repository, GitHub decides integration at protected merge. Return a stale or conflicting PR to its agent to refresh and revalidate. Retire legacy path and scope lock authority through a supported runtime-store migration, not direct SQLite or filesystem cleanup.

## Background

- Freeze the custodian/path transaction design in WI-60546 and the claim-holder edit exception in WI-60547. Neither is to ship. Keep their historical receipts and evidence; this decision does not release a claim, undo a transition or apply the exception.

- WI-60548 completed on PR #155. Its unfinalized runtime is a legacy gap: the supported migration must detect and retire its legacy path/scope locks when that runtime store is opened or explicitly targeted, without repairing or reconciling the historical work item.

## Tasks

- [ ] Write a successor to ADR-007 for workspace coordination and identify the repository policy and operator guidance it replaces. Distinguish path-selected validation policies from path locks: the former remain. Existing enforcement stays in effect until each replacement passes review.

- [ ] Specify the supported migration: deterministically identify known legacy path/scope locks in each opened or explicitly targeted runtime store; transactionally retire/purge only those locks; preserve claim, event and receipt history; and emit a cleanup receipt with per-store counts. Forbid direct SQLite/filesystem cleanup, an unsafe broad store scan, and history rewrite.

- [ ] Specify the mixed-version fence: after migration, an older binary must fail closed rather than silently recreate lock authority. Define the compatibility/version check and the operator-visible failure and receipt before removing the legacy writers.

- [ ] Specify four separate later cuts, in order: remove the unused claim-verification API after checking callers and exports; verify PR scope independently of lock audits; land the migration and mixed-version fence; then remove lock CLI/API/runtime/projection and claim-gated path authority. Claims remain only assignment, TTL and audit lineage; short local atomic runtime operations remain. No source deletion in this item.

## Acceptance Criteria

- [ ] The decision names the authority for assignment, integration and runtime consistency. It keeps exact provider PR base/head verification, claim lineage and TTL, evidence, schemas and checklists. It retains short atomic runtime transactions and rejects stale writes rather than losing an accepted update.

- [ ] The migration identifies legacy locks deterministically only in a runtime store it opens or is explicitly given, transactionally retires/purges them, preserves claim/event/receipt history, and reports cleanup receipts and counts. It forbids direct SQLite/filesystem cleanup, unsafe broad scans and history rewrite; it also fences mixed versions so old binaries fail closed instead of recreating lock authority.

- [ ] The migration explains what happens to existing claims, historical lock/audit evidence, retired commands and clients. It does not change branch protection, introduce substitute filesystem authority, or make a forge mandatory for all Doc-Vader consumers.

- [ ] Each later code cut needs an admitted scoped item, valid execution authority and an approved red-green test plan. Cover stale/conflicting PRs, exact base/head mismatch, concurrent stale updates, legacy cleanup receipts/counts, mixed-version refusal, and preservation of historical evidence before deleting old guards.

## Relationships

- `targets`: `work-item:60546` Note: Supersedes the lock-centric design, not the no-lost-update requirement.

- `targets`: `work-item:60547` Note: Supersedes the proposed lock-holder exception; do not apply its policy hunk.
