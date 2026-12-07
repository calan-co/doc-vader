---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60546
title: Serialize claim-backed Work Item writers
type: work-item
subtype: task
lifecycle: active
status: ready
status_reason: prioritized
priority: high
links:
  evidence:
    - '[[record-20261207-061631-60546]]'
tags:
  - afk
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60546
    at: '2026-12-07T06:19:59.556Z'
    before_sha256: 15da5b1be002b3898a26d335c55c04d1067a41eeec88d8d03b5768801a607b3e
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

Prevent two cooperating writers from overwriting the same Work Item. Provide one transaction per canonical repository root and Work Item, usable by existing lifecycle writers and future metadata writers without depending on a metadata patch command.

## Tasks

- [ ] Trace every path that rewrites, archives, or unlinks an existing Work Item: transitions and claim release, forced recovery, Record creation and linking, finalization and auto-finalization, scan/ingest, and historical merge reconciliation. Identify which paths share an existing writer and which need the transaction directly.

- [ ] Acquire the transaction before reading bytes for an update or changing runtime authority. Under it, revalidate the canonical root, item, live lease and required output locks for claim-backed operations. Keep existing authority rules for non-claim writers; serialization grants no authority.

- [ ] For operations that can change multiple items, including forced recovery, determine the full target set and acquire it in stable order before any mutation. Hold all transactions through final writes, Record links, archive moves, unlinks and authority changes; release only those owned by this operation.

- [ ] Add public-seam contention tests for each independent writer and tests of root binding, lease validation, multi-item acquisition and release on failure.

## Acceptance Criteria

- [ ] With a transaction held on any target, each competing writer reports contention before changing Work Item, Record or archive bytes, receipts, claims, locks or execution state. Forced recovery with its last target busy leaves every earlier target unchanged and releases newly acquired transactions.

- [ ] When an existing writer wins, its result survives: a competitor cannot commit a stale read, remove the winner's transaction or orphan a Record or archive. A fresh authorized retry reads the committed state and preserves its evidence.

- [ ] Equivalent paths to the same canonical item serialize together. A wrong root, item or lease cannot authorize writes or release a transaction held by another owner; unrelated items can proceed independently.

- [ ] The regressions run against the staging lifecycle commands and shared transaction without importing or implementing WI-60541 metadata patching. A writer inventory maps each mutation path to its guard and test or explains why it does not write a Work Item.

## Relationships

- `depends_on`: `work-item:60539`
