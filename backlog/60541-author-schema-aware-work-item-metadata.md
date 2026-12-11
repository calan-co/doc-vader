---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60541
title: Author schema-aware Work Item metadata
summary: Claim-authorized, schema-validated allowlisted metadata patches with no durable lock authority.
type: work-item
subtype: feature
lifecycle: active
status: completed
status_reason: completed
priority: high
completed_date: '2026-12-10'
links:
  reference:
    - '[[work-package-store-contract]]'
    - '[[60539-set-canonical-work-item-state]]'
  evidence:
    - '[[record-wi-60541-validation-d067c2e]]'
    - '[[record-wi-60541-validation-3549afb]]'
    - '[[record-wi-60541-validation-0293f6c]]'
    - '[[record-wi-60541-validation-16e3763]]'
    - '[[record-wi-60541-validation-c1acba0]]'
    - '[[record-wi-60541-validation-b2996f5]]'
    - '[[record-wi-60541-node22-json-stderr]]'
    - '[[record-wi-60541-final-terminal-validation]]'
    - '[[record-wi-60541-race-sync-validation]]'
    - '[[record-wi-60541-preterminal-62d2d070]]'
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
  - item: wi:60541
    at: '2026-12-10T12:53:02.822Z'
    before_sha256: cb297c08a99804844887cb0c97d12a90eb60eb26170e61880c97e724c54e502f
    category: terminal
    rule: completed-from-running
    from:
      lifecycle: active
      status: running
      status_reason: reverting-for-pr-workflow
    to:
      lifecycle: active
      status: completed
      status_reason: completed
    claim_sha256: bbd6f02b9b872e177d4d547420bf59da262403a644e9846223117f2831b8f758
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/170
      prId: 5753893326
      repoId: 1095948626
      source: pilot-readiness/wi60541-no-lock-recreation
      head: c9a8fbd9def4032bc52582646c1b0cd98cfcd542
      target: staging
      base: 8f8579bccc89b0dcef2f785f50f7a2f7a8074433
      inputs:
        - .changeset/work-patch-metadata.md
        - backlog/60541-author-schema-aware-work-item-metadata.md
        - backlog/audit/auditing-backlog-report.json
        - backlog/records/record-wi-60541-validation-3549afb.md
        - backlog/records/record-wi-60541-validation-d067c2e.md
        - cli/doc-vader.ts
        - lib/task/transition.ts
        - lib/work-management/index.ts
        - lib/work/atomic-write.ts
        - lib/work/command-inventory.ts
        - lib/work/patch-metadata.ts
        - lib/work/pull-request-scope.ts
        - lib/work/set-state.ts
        - schemas/work-management/contracts/work-item-structure.json
        - tests/work-patch.test.ts
        - tests/work-pr-scope.test.ts
      outputs:
        - backlog/60541-author-schema-aware-work-item-metadata.md
      digest: fe46fb825346eb637d2f801ddad8fd159de7b83ef44acc69012c5272af4405fb
  - item: wi:60541
    at: '2026-12-10T13:11:56.763Z'
    before_sha256: 0daf5d28d7e59637289d9bc5f2e0450b6f159a400d763409eab3fe057b579b45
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
  - item: wi:60541
    at: '2026-12-10T14:12:41.904Z'
    before_sha256: 899c84f320cee048730bea370682dfd8090ab04715a74cd3290ad9173c1f67c9
    category: terminal
    rule: completed-from-running
    from:
      lifecycle: active
      status: running
      status_reason: implementation
    to:
      lifecycle: active
      status: completed
      status_reason: completed
    claim_sha256: 31431a93aad6d8d8530b6ae5dbfc2b8106ae4b1f050d31b1fded1012fa801c8b
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/170
      prId: 5753893326
      repoId: 1095948626
      source: pilot-readiness/wi60541-no-lock-recreation
      head: b724ad34b7ecb28b60304762eacf419c0d420d7f
      target: staging
      base: 8f8579bccc89b0dcef2f785f50f7a2f7a8074433
      inputs:
        - .changeset/work-patch-metadata.md
        - backlog/60541-author-schema-aware-work-item-metadata.md
        - backlog/audit/auditing-backlog-report.json
        - backlog/records/record-wi-60541-validation-0293f6c.md
        - backlog/records/record-wi-60541-validation-3549afb.md
        - backlog/records/record-wi-60541-validation-d067c2e.md
        - cli/doc-vader.ts
        - lib/task/transition.ts
        - lib/work-management/index.ts
        - lib/work/atomic-write.ts
        - lib/work/command-inventory.ts
        - lib/work/patch-metadata.ts
        - lib/work/pull-request-scope.ts
        - lib/work/set-state.ts
        - schemas/work-management/contracts/work-item-structure.json
        - tests/work-patch.test.ts
        - tests/work-pr-scope.test.ts
      outputs:
        - backlog/60541-author-schema-aware-work-item-metadata.md
      digest: 87a58260f575fe690e0795c280227298c4291dd21492b5f2025e58a3607d3e0c
  - item: wi:60541
    at: '2026-12-10T14:20:48.744Z'
    before_sha256: 154c54fac3d074b26ca581a41d5ea153f8db86ea17924f98049dc5da66556f54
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
    claim_sha256: 31431a93aad6d8d8530b6ae5dbfc2b8106ae4b1f050d31b1fded1012fa801c8b
  - item: wi:60541
    at: '2026-12-10T14:35:11.624Z'
    before_sha256: e37b48145c78becce739d44d19ebc856d4a186bb644647ff7bae09925b76b41d
    category: terminal
    rule: completed-from-running
    from:
      lifecycle: active
      status: running
      status_reason: reverting-for-pr-workflow
    to:
      lifecycle: active
      status: completed
      status_reason: completed
    claim_sha256: 31431a93aad6d8d8530b6ae5dbfc2b8106ae4b1f050d31b1fded1012fa801c8b
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/170
      prId: 5753893326
      repoId: 1095948626
      source: pilot-readiness/wi60541-no-lock-recreation
      head: cdf4fb559d6d9ce56e38dea1419e25d0d6465f97
      target: staging
      base: 8f8579bccc89b0dcef2f785f50f7a2f7a8074433
      inputs:
        - .changeset/work-patch-metadata.md
        - backlog/60541-author-schema-aware-work-item-metadata.md
        - backlog/audit/auditing-backlog-report.json
        - backlog/records/record-wi-60541-validation-0293f6c.md
        - backlog/records/record-wi-60541-validation-16e3763.md
        - backlog/records/record-wi-60541-validation-3549afb.md
        - backlog/records/record-wi-60541-validation-d067c2e.md
        - cli/doc-vader.ts
        - lib/task/transition.ts
        - lib/work-management/index.ts
        - lib/work/atomic-write.ts
        - lib/work/command-inventory.ts
        - lib/work/patch-metadata.ts
        - lib/work/pull-request-scope.ts
        - lib/work/set-state.ts
        - schemas/work-management/contracts/work-item-structure.json
        - tests/work-patch.test.ts
        - tests/work-pr-scope.test.ts
      outputs:
        - backlog/60541-author-schema-aware-work-item-metadata.md
      digest: bb3cb522b12944454cefc8b124aa1b993ba204b2ad4be1d6deebdb667bfcc493
  - item: wi:60541
    at: '2026-12-10T14:48:01.072Z'
    before_sha256: 65a14b3b3643c6be5f6aff4916ccf208da2688e78c2a535ad93819ca4c73ebd6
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
    claim_sha256: 31431a93aad6d8d8530b6ae5dbfc2b8106ae4b1f050d31b1fded1012fa801c8b
  - item: wi:60541
    at: '2026-12-10T15:02:09.181Z'
    before_sha256: 98531731b64f93c7102ea27fee320bce36251621d7cd4268564efa0a1de5cc62
    category: terminal
    rule: completed-from-running
    from:
      lifecycle: active
      status: running
      status_reason: reverting-for-pr-workflow
    to:
      lifecycle: active
      status: completed
      status_reason: completed
    claim_sha256: 31431a93aad6d8d8530b6ae5dbfc2b8106ae4b1f050d31b1fded1012fa801c8b
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/170
      prId: 5753893326
      repoId: 1095948626
      source: pilot-readiness/wi60541-no-lock-recreation
      head: 4512d43795959124ed2570ceafcbe60b01ed3335
      target: staging
      base: 8f8579bccc89b0dcef2f785f50f7a2f7a8074433
      inputs:
        - .changeset/work-patch-metadata.md
        - backlog/60541-author-schema-aware-work-item-metadata.md
        - backlog/audit/auditing-backlog-report.json
        - backlog/records/record-wi-60541-validation-0293f6c.md
        - backlog/records/record-wi-60541-validation-16e3763.md
        - backlog/records/record-wi-60541-validation-3549afb.md
        - backlog/records/record-wi-60541-validation-c1acba0.md
        - backlog/records/record-wi-60541-validation-d067c2e.md
        - cli/doc-vader.ts
        - lib/task/transition.ts
        - lib/work-management/index.ts
        - lib/work/atomic-write.ts
        - lib/work/command-inventory.ts
        - lib/work/patch-metadata.ts
        - lib/work/pull-request-scope.ts
        - lib/work/set-state.ts
        - schemas/work-management/contracts/work-item-structure.json
        - tests/work-patch.test.ts
        - tests/work-pr-scope.test.ts
      outputs:
        - backlog/60541-author-schema-aware-work-item-metadata.md
      digest: 7069c5498735dd2dab94c265e1b25ca7949b4f1ac7629c7c2c6b695bfe9e35b3
  - item: wi:60541
    at: '2026-12-10T15:08:33.509Z'
    before_sha256: 627ba496a21e658a77befd304862257944fa54d4621227870097322775c7eb2d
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
    claim_sha256: 31431a93aad6d8d8530b6ae5dbfc2b8106ae4b1f050d31b1fded1012fa801c8b
  - item: wi:60541
    at: '2026-12-10T15:44:19.981Z'
    before_sha256: 7cce295472c4f95e7af763032edf0680f3b4f209c6c9a8baa355c59acca7fb35
    category: terminal
    rule: completed-from-running
    from:
      lifecycle: active
      status: running
      status_reason: reverting-for-pr-workflow
    to:
      lifecycle: active
      status: completed
      status_reason: completed
    claim_sha256: 31431a93aad6d8d8530b6ae5dbfc2b8106ae4b1f050d31b1fded1012fa801c8b
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/170
      prId: 5753893326
      repoId: 1095948626
      source: pilot-readiness/wi60541-no-lock-recreation
      head: dd9cffd5b6ce2d0d2b285031623c5bfdd27086e9
      target: staging
      base: 8f8579bccc89b0dcef2f785f50f7a2f7a8074433
      inputs:
        - .changeset/work-patch-metadata.md
        - backlog/60541-author-schema-aware-work-item-metadata.md
        - backlog/audit/auditing-backlog-report.json
        - backlog/records/record-wi-60541-validation-0293f6c.md
        - backlog/records/record-wi-60541-validation-16e3763.md
        - backlog/records/record-wi-60541-validation-3549afb.md
        - backlog/records/record-wi-60541-validation-b2996f5.md
        - backlog/records/record-wi-60541-validation-c1acba0.md
        - backlog/records/record-wi-60541-validation-d067c2e.md
        - cli/doc-vader.ts
        - lib/task/transition.ts
        - lib/work-management/index.ts
        - lib/work/atomic-write.ts
        - lib/work/command-inventory.ts
        - lib/work/patch-metadata.ts
        - lib/work/pull-request-scope.ts
        - lib/work/set-state.ts
        - schemas/work-management/contracts/work-item-structure.json
        - tests/work-patch.test.ts
        - tests/work-pr-scope.test.ts
      outputs:
        - backlog/60541-author-schema-aware-work-item-metadata.md
      digest: 4f980492116d71e20bbf41db5b56ce2ac2e8e9eb131e2a67aa1a21526d36d077
  - item: wi:60541
    at: '2026-12-10T16:07:29.448Z'
    before_sha256: 5532400d4e7ce120d102cda2ccd0eabcc8592eca9f6f5db0eb6cc400f7e2ab4e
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
    claim_sha256: 31431a93aad6d8d8530b6ae5dbfc2b8106ae4b1f050d31b1fded1012fa801c8b
  - item: wi:60541
    at: '2026-12-10T19:17:12.259Z'
    before_sha256: 66c25a7a9509afd834b623fa68a4762634d06d9534740f60c5418c8b44f257fe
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
    claim_sha256: e3034da660e01154eddc60b0682ac5387aac645b621e352d61fa8c1fb8942ccf
  - item: wi:60541
    at: '2026-12-10T19:24:12.214Z'
    before_sha256: 99602b2b08198c5b0a034a0ae3e173899949bba655c2dd7f73cdb758963f1ce6
    category: terminal
    rule: completed-from-running
    from:
      lifecycle: active
      status: running
      status_reason: reverting-for-pr-workflow
    to:
      lifecycle: active
      status: completed
      status_reason: completed
    claim_sha256: e3034da660e01154eddc60b0682ac5387aac645b621e352d61fa8c1fb8942ccf
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/170
      prId: 5753893326
      repoId: 1095948626
      source: pilot-readiness/wi60541-no-lock-recreation
      head: 6a2c8f60e6b11a5595d7b2704fe431dd1515a3a5
      target: staging
      base: 8f8579bccc89b0dcef2f785f50f7a2f7a8074433
      inputs:
        - .changeset/work-patch-metadata.md
        - backlog/60541-author-schema-aware-work-item-metadata.md
        - backlog/audit/auditing-backlog-report.json
        - backlog/records/record-wi-60541-final-terminal-validation.md
        - backlog/records/record-wi-60541-node22-json-stderr.md
        - backlog/records/record-wi-60541-validation-0293f6c.md
        - backlog/records/record-wi-60541-validation-16e3763.md
        - backlog/records/record-wi-60541-validation-3549afb.md
        - backlog/records/record-wi-60541-validation-b2996f5.md
        - backlog/records/record-wi-60541-validation-c1acba0.md
        - backlog/records/record-wi-60541-validation-d067c2e.md
        - cli/doc-vader.ts
        - lib/runtime/sqlite-json.ts
        - lib/task/transition.ts
        - lib/work-management/index.ts
        - lib/work/atomic-write.ts
        - lib/work/command-inventory.ts
        - lib/work/patch-metadata.ts
        - lib/work/pull-request-scope.ts
        - lib/work/set-state.ts
        - schemas/work-management/contracts/work-item-structure.json
        - tests/work-patch.test.ts
        - tests/work-pr-scope.test.ts
      outputs:
        - backlog/60541-author-schema-aware-work-item-metadata.md
      digest: 0fb4053c4a86100160cc515feefd4883650094c117e0630358ec87eee4630936
  - item: wi:60541
    at: '2026-12-10T21:12:19.325Z'
    before_sha256: a92d7faa78539a392a1148ea63fea99013694b8efa4191d03457e33450814aa6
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
    claim_sha256: e3034da660e01154eddc60b0682ac5387aac645b621e352d61fa8c1fb8942ccf
  - item: wi:60541
    at: '2026-12-10T21:39:33.284Z'
    before_sha256: c23f481296626c23083aa1f4bb52dbac52a8996952312b4daae8383100346e6c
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
    claim_sha256: e3034da660e01154eddc60b0682ac5387aac645b621e352d61fa8c1fb8942ccf
  - item: wi:60541
    at: '2026-12-10T21:40:36.264Z'
    before_sha256: 5fc865634affd049773ebb6e34789a6e853abd5ea0ae058e19287436c5fda69f
    category: terminal
    rule: completed-from-running
    from:
      lifecycle: active
      status: running
      status_reason: reverting-for-pr-workflow
    to:
      lifecycle: active
      status: completed
      status_reason: completed
    claim_sha256: e3034da660e01154eddc60b0682ac5387aac645b621e352d61fa8c1fb8942ccf
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/170
      prId: 5753893326
      repoId: 1095948626
      source: pilot-readiness/wi60541-no-lock-recreation
      head: 39701d36e5fda5b80d3c53e7d0929d284f4a9041
      target: staging
      base: 8f8579bccc89b0dcef2f785f50f7a2f7a8074433
      inputs:
        - .changeset/work-patch-metadata.md
        - backlog/60541-author-schema-aware-work-item-metadata.md
        - backlog/audit/auditing-backlog-report.json
        - backlog/records/record-wi-60541-final-terminal-validation.md
        - backlog/records/record-wi-60541-node22-json-stderr.md
        - backlog/records/record-wi-60541-preterminal-62d2d070.md
        - backlog/records/record-wi-60541-race-sync-validation.md
        - backlog/records/record-wi-60541-validation-0293f6c.md
        - backlog/records/record-wi-60541-validation-16e3763.md
        - backlog/records/record-wi-60541-validation-3549afb.md
        - backlog/records/record-wi-60541-validation-b2996f5.md
        - backlog/records/record-wi-60541-validation-c1acba0.md
        - backlog/records/record-wi-60541-validation-d067c2e.md
        - cli/doc-vader.ts
        - lib/runtime/sqlite-json.ts
        - lib/task/transition.ts
        - lib/work-management/index.ts
        - lib/work/atomic-write.ts
        - lib/work/command-inventory.ts
        - lib/work/patch-metadata.ts
        - lib/work/pull-request-scope.ts
        - lib/work/set-state.ts
        - schemas/work-management/contracts/work-item-structure.json
        - tests/work-patch.test.ts
        - tests/work-pr-scope.test.ts
      outputs:
        - backlog/60541-author-schema-aware-work-item-metadata.md
      digest: f2a3700feff4a213b55a8088ebf7b4cdf2628dbd70f5c4840441d5f891e8f41a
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
