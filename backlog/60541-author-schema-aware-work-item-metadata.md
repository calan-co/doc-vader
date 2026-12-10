---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60541
title: Author schema-aware Work Item metadata
summary: Claim-authorized, schema-validated allowlisted metadata patches with no durable lock authority.
type: work-item
subtype: feature
lifecycle: active
status: running
status_reason: reverting-for-pr-workflow
priority: high
links:
  reference:
    - '[[work-package-store-contract]]'
    - '[[60539-set-canonical-work-item-state]]'
  evidence:
    - '[[record-wi-60541-validation-d067c2e]]'
    - '[[record-wi-60541-validation-3549afb]]'
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/170
tags:
  - work-management
  - afk
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60541
    at: '2026-12-06T10:13:08.839Z'
    before_sha256: f43fa396b5d8a482364333f37f489ede2a068b3a3dac1d73754ea673fe69ccae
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
  - item: wi:60541
    at: '2026-12-10T12:25:27.629Z'
    before_sha256: 86b76bbd73321ef3bf610c3d8885505e872da4ae336d5e0101f2b42a47e8d3e5
    category: execution
    rule: rollback-completed-to-running-for-pr-workflow
    from:
      lifecycle: active
      status: completed
      status_reason: completed
    to:
      lifecycle: active
      status: running
      status_reason: reverting-for-pr-workflow
    claim_sha256: bbd6f02b9b872e177d4d547420bf59da262403a644e9846223117f2831b8f758
metadata_receipts:
  - item: wi:60541
    at: '2026-12-10T09:46:36.720Z'
    before_sha256: e3efeffba3c3d049be8fb6bc1f0d06863bce753417a890e754384d66914b5a5b
    claim_sha256: bbd6f02b9b872e177d4d547420bf59da262403a644e9846223117f2831b8f758
    operations_sha256: 5364633b6c9a00b2cca29f2fbc744ae0e5306ffada018365b5775a04994c76bd
    paths:
      - /summary
  - item: wi:60541
    at: '2026-12-10T12:07:04.967Z'
    before_sha256: c04fd11ab1edb26bc4a7eaf49d4f238a2480156a1f6054f88cb748659f60bac3
    claim_sha256: bbd6f02b9b872e177d4d547420bf59da262403a644e9846223117f2831b8f758
    operations_sha256: 715bee070c9cc467836faaa63a964257ff69bd1f8e8fe0fb168df741fb8ea312
    paths:
      - /links/pull_requests
  - item: wi:60541
    at: '2026-12-10T12:15:02.728Z'
    before_sha256: c0c28106eb74eb1edf7939333cb4980dc2e510fe2a51f9df0d15bb8c1799b5b2
    claim_sha256: bbd6f02b9b872e177d4d547420bf59da262403a644e9846223117f2831b8f758
    operations_sha256: 31065f58e87ec19873c602a4c76e7706f547bfba8668e5b455ea41439b4de374
    paths:
      - /links/evidence/0
---

## Goal

Let an active same-Work-Item claim holder atomically patch allowlisted typed metadata without transition authority or durable lock authority.

## Tasks

- [x] Define and test RFC6901 add, replace and remove operations for allowlisted metadata.

- [x] Validate the candidate schema and recheck the active same-Work-Item claim immediately before byte-CAS atomic rename.

- [x] Emit token-free metadata provenance while preserving the Markdown body and rejecting protected or terminal mutations.

## Acceptance Criteria

- [x] `dv work patch` changes only tags, summary, owner, and allowlisted links metadata; workflow state, identity, completion dates, and receipts remain protected.

- [x] An ephemeral per-item filesystem operation plus byte-CAS atomic rename rejects stale bytes and an inactive or mismatched claim; it creates no durable lock authority.

- [x] Schema validation failure, protected paths, and pre-commit faults leave canonical bytes unchanged; post-commit verification faults are distinguishable and metadata receipts contain no claim token.

## Relationships

- `part_of`: `work-item:integration-independent-work-and-policy-architecture` Note: Implements bounded metadata authoring aligned with the Work-package store contract.
