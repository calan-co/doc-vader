---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60556
title: Restore CI test parity to the pre-push hook
type: work-item
subtype: task
lifecycle: active
status: running
status_reason: reverting-for-pr-workflow
priority: medium
links:
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/171
  evidence:
    - '[[record-wi60556-final-ca34dabe]]'
    - '[[record-wi60556-final-restoration]]'
    - '[[record-wi-60556-closure-evidence-remediation]]'
    - '[[record-wi-60556-preterminal-8cd2b21f]]'
    - '[[record-wi-60556-final-ci-audit-6ca9ac76]]'
tags:
  - afk
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60556
    at: '2026-12-11T06:15:52.545Z'
    before_sha256: 49d4e7d13ae0bc277502df61e08eb68ba82133eb1117c6261cf259ea862f6b10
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
  - item: wi:60556
    at: '2026-12-11T06:16:04.120Z'
    before_sha256: 39a169ddd46da2ee1df459a90310a952a8108aa80809975c7bc50770a8924104
    category: execution
    rule: forward-ready-to-running
    from:
      lifecycle: active
      status: ready
      status_reason: prioritized
    to:
      lifecycle: active
      status: running
      status_reason: implementation
    claim_sha256: 19ab31f8c0a6173dba0eda6ec4ab24b6522aca8f6bc30150ff23f9ab186ce215
  - item: wi:60556
    at: '2026-12-11T07:25:35.157Z'
    before_sha256: 0589e6355ab9cd4e863cdee32915a2a3f2015ff1450779d06b5daf4d334494f3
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
    claim_sha256: 19ab31f8c0a6173dba0eda6ec4ab24b6522aca8f6bc30150ff23f9ab186ce215
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/171
      prId: 5769743765
      repoId: 1095948626
      source: pilot-readiness/wi-prepush-ci-parity
      head: 3913d8d0d19177a3456218b992648e61ec8dc7c6
      target: staging
      base: 32745ba4c483aae56f7af413f284d425650898d3
      inputs:
        - backlog/60556-restore-ci-test-parity-to-pre-push.md
        - backlog/records/record-wi60556-final-ca34dabe.md
      outputs:
        - backlog/60556-restore-ci-test-parity-to-pre-push.md
      digest: 2555b66854b402f04006efeffb6aa05e5b5831becdd4d4059ceb7403352aebc6
  - item: wi:60556
    at: '2026-12-11T22:48:09.348Z'
    before_sha256: b484d28e4355cfcfbb76a14e509ccafe7122918ef02818ade44dc054f07525fa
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
    claim_sha256: 19ab31f8c0a6173dba0eda6ec4ab24b6522aca8f6bc30150ff23f9ab186ce215
  - item: wi:60556
    at: '2026-12-11T22:58:46.886Z'
    before_sha256: bf97c819808c6b40caa041b4061f85d8f92fdae115b06e08d46abe32a468c0a1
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
    claim_sha256: d047fb62f0db5be0a62920520407998386f79e6150356ab0b5cfc5858c9475d3
  - item: wi:60556
    at: '2026-12-11T23:00:39.193Z'
    before_sha256: d69c11550dd01db1650cccb8ba23f94c4205bc1bbfba7fb08218a8326c13088a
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
    claim_sha256: d047fb62f0db5be0a62920520407998386f79e6150356ab0b5cfc5858c9475d3
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/171
      prId: 5769743765
      repoId: 1095948626
      source: pilot-readiness/wi-prepush-ci-parity
      head: b6c78b0495cc61093a3a3327de16e595eaae40f4
      target: staging
      base: 32745ba4c483aae56f7af413f284d425650898d3
      inputs:
        - backlog/60556-restore-ci-test-parity-to-pre-push.md
        - backlog/records/record-wi60556-final-ca34dabe.md
        - backlog/records/record-wi60556-final-restoration.md
      outputs:
        - backlog/60556-restore-ci-test-parity-to-pre-push.md
      digest: d96f8a9de644faab7d3d6e5ba1ed1c765068a5e80528500ce16a6cf92c3dfed5
  - item: wi:60556
    at: '2026-12-11T23:10:14.687Z'
    before_sha256: a21befab6168e087c80b5e6f22257a499880e2db0ad6c002932180092434b49c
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
    claim_sha256: ba691ba042bcedd9a61a36f5969026bc95859dccdc7e47f24e6bce35673baf2f
  - item: wi:60556
    at: '2026-12-11T23:40:21.759Z'
    before_sha256: 8d06cc78ff996e800cfd148074b87b9fad26f1c21cd09438d619507a4d7adfde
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
    claim_sha256: 9c3e953ebbde80cd9bf11e0c56e74b1894060fd0656a0f3ec6e1c4c3fcc1f4d4
  - item: wi:60556
    at: '2026-12-11T23:44:47.430Z'
    before_sha256: ae7120b708425446213c63351a840e138171b10d2fc73fe7107f0a6cf07d2f66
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
    claim_sha256: 9c3e953ebbde80cd9bf11e0c56e74b1894060fd0656a0f3ec6e1c4c3fcc1f4d4
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/171
      prId: 5769743765
      repoId: 1095948626
      source: pilot-readiness/wi-prepush-ci-parity
      head: cb226f4fdddcf827a0d799c1f023ad5d5155e204
      target: staging
      base: 32745ba4c483aae56f7af413f284d425650898d3
      inputs:
        - backlog/60556-restore-ci-test-parity-to-pre-push.md
        - backlog/records/record-wi-60556-closure-evidence-remediation.md
        - backlog/records/record-wi-60556-preterminal-8cd2b21f.md
        - backlog/records/record-wi60556-final-ca34dabe.md
        - backlog/records/record-wi60556-final-restoration.md
      outputs:
        - backlog/60556-restore-ci-test-parity-to-pre-push.md
      digest: 5a19609822902678dcb23e923c74cc14e4dd1ecd5da58635b6af4d71bc088be8
  - item: wi:60556
    at: '2026-12-11T23:56:59.601Z'
    before_sha256: 926e4f085116612add43995f2367f6ef148b26d44033e8c3ce5cb1311b075f32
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
    claim_sha256: 9c3e953ebbde80cd9bf11e0c56e74b1894060fd0656a0f3ec6e1c4c3fcc1f4d4
  - item: wi:60556
    at: '2026-12-12T00:00:09.460Z'
    before_sha256: 5353501938dcea8497275bff536e71d69dcb3d4c973d21cebfbce339c40e5ff5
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
    claim_sha256: 9c3e953ebbde80cd9bf11e0c56e74b1894060fd0656a0f3ec6e1c4c3fcc1f4d4
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/171
      prId: 5769743765
      repoId: 1095948626
      source: pilot-readiness/wi-prepush-ci-parity
      head: ddf8321cc6acea1ccddc645a28a4eb36e3a560ab
      target: staging
      base: 32745ba4c483aae56f7af413f284d425650898d3
      inputs:
        - backlog/60556-restore-ci-test-parity-to-pre-push.md
        - backlog/records/record-wi-60556-closure-evidence-remediation.md
        - backlog/records/record-wi-60556-final-ci-audit-6ca9ac76.md
        - backlog/records/record-wi-60556-preterminal-8cd2b21f.md
        - backlog/records/record-wi60556-final-ca34dabe.md
        - backlog/records/record-wi60556-final-restoration.md
      outputs:
        - backlog/60556-restore-ci-test-parity-to-pre-push.md
      digest: dad9ac49d1add3a60685e9142c5aff4c55008676d55b252630a0a422e6242d39
  - item: wi:60556
    at: '2026-12-12T00:03:03.991Z'
    before_sha256: dad5d8cecae742e60b0903ef58d734c747e58a9c735a4edec36d1904d148c89f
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
    claim_sha256: 9c3e953ebbde80cd9bf11e0c56e74b1894060fd0656a0f3ec6e1c4c3fcc1f4d4
  - item: wi:60556
    at: '2026-12-12T00:05:59.053Z'
    before_sha256: 5e1ca912890a1bcb56aea3f0eca26fe15a36b83dd48e5ea619800622213273f6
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
    claim_sha256: 9c3e953ebbde80cd9bf11e0c56e74b1894060fd0656a0f3ec6e1c4c3fcc1f4d4
  - item: wi:60556
    at: '2026-12-12T00:20:27.023Z'
    before_sha256: 02f1a97c11b20791aee2b6a2694f60b5a741d51b59236aa388f715d630097dd7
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
    claim_sha256: 9c3e953ebbde80cd9bf11e0c56e74b1894060fd0656a0f3ec6e1c4c3fcc1f4d4
---

## Goal

Make the pre-push hook run a bounded representative test check so stale public CLI contract expectations fail before push while retaining fast policy checks.

## Tasks

- [x] Measure existing pre-push duration and select a deterministic bounded test command or affected-test strategy that catches removed-command contract regressions.

- [x] Add the selected test check after existing schema, changeset, and work-item policy checks with clear failure output.

- [x] Add hook-level regressions for a stale removed-command expectation and a passing representative change.

## Acceptance Criteria

- [x] A stale test expecting a removed public CLI command to succeed causes pre-push to fail before push.

- [x] The hook retains existing policy checks and documents a bounded test-selection and timing policy.

- [x] Regressions prove both failing stale-contract and passing representative paths.

## Relationships

- `depends_on`: `work-item:60555`

## Notes

- Created after PR #168 CI caught a stale dv lock expectation that the configured pre-push policy checks did not execute.
- 2026-12-11: Closed as completed with evidence in backlog/audit/auditing-backlog-report.json.
