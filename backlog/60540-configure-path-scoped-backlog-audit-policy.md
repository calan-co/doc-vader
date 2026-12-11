---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60540
title: Configure path-scoped backlog audit policy
type: work-item
subtype: task
lifecycle: active
status: completed
status_reason: completed
priority: high
completed_date: '2026-12-11'
links:
  depends_on:
    - '[[60539-set-canonical-work-item-state]]'
  evidence:
    - '[[record-wi-60540-integrated-validation]]'
    - '[[record-wi-60540-terminal-validation]]'
    - '[[record-wi-60540-exact-head-c0fc07c1]]'
    - '[[record-wi-60540-preterminal-de028b58]]'
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/169
tags:
  - afk
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60540
    at: '2026-12-04T04:47:13.939Z'
    before_sha256: 99b27ca0e9c1d6a0062240738d97b2b3c7145595aaa95faec3076c32f1e3034c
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
  - item: wi:60540
    at: '2026-12-10T11:10:39.731Z'
    before_sha256: bbae3758fb049e2f07e17f155c82c9fb50f038fb6fdf5129a7e6521169ef20d8
    category: execution
    rule: forward-ready-to-running
    from:
      lifecycle: active
      status: ready
      status_reason: recoverable
    to:
      lifecycle: active
      status: running
      status_reason: implementation
    claim_sha256: 5984e3cfc475017ca2cbd9e288e30fff65095a8bc0cd5c4d4068bd1953d6fff7
  - item: wi:60540
    at: '2026-12-11T04:07:03.227Z'
    before_sha256: ec2bbc201ef3985ec4f521cfb785e2e88e5ac85b9fa73f99a205fe5d586c36b4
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
    claim_sha256: 43df2d62077ded55030f7fc6ce5499fc5f555dedc83048011d7c6e5686e10244
  - item: wi:60540
    at: '2026-12-11T04:38:38.186Z'
    before_sha256: 87db69956dfb0b9e193e00ab3789a8db9826b8bc09bda1197254844d82a080d6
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
    claim_sha256: 43df2d62077ded55030f7fc6ce5499fc5f555dedc83048011d7c6e5686e10244
    pr_scope:
      pr: https://github.com/calan-co/doc-vader/pull/169
      prId: 5751594007
      repoId: 1095948626
      source: pilot-readiness/wi60540-post-c4
      head: 985a8fa27c7a69c73102ea9d7282c0fd33626313
      target: staging
      base: f9ab06c4467b6b06146b68f7d7972d05a43adb77
      inputs:
        - .changeset/path-scoped-backlog-audit-policy.md
        - README.md
        - backlog/60540-configure-path-scoped-backlog-audit-policy.md
        - backlog/audit/auditing-backlog-report.json
        - backlog/records/record-wi-60540-exact-head-c0fc07c1.md
        - backlog/records/record-wi-60540-integrated-validation.md
        - backlog/records/record-wi-60540-preterminal-de028b58.md
        - backlog/records/record-wi-60540-terminal-validation.md
        - lib/backlog/audit.ts
        - tests/backlog-audit.test.ts
      outputs:
        - backlog/60540-configure-path-scoped-backlog-audit-policy.md
      digest: 024531d98460539cc3ef07a630a1c32b25cfe9c2050c6f40ff1cfbd349802c34
metadata_receipts:
  - item: wi:60540
    at: '2026-12-11T01:21:23.582Z'
    before_sha256: d998bcc0d3113677154f4961a4f3c22e74bdf2dcafb825f3717fd3798d23859f
    claim_sha256: 43df2d62077ded55030f7fc6ce5499fc5f555dedc83048011d7c6e5686e10244
    operations_sha256: b4d40d288cbb253f09e82d8619dd3b64dbcf5155a1c9aefafe198760b30ec8da
    paths:
      - /links/evidence
---

## Goal

Let repositories configure how backlog validation treats independent roots and archived items by path, without changing the default audit result.

## Tasks

- [x] Define path rules in the backlog validation profile, including how paths are resolved and which rule wins when two match.

- [x] Apply the selected rule to audit findings and exit status while keeping archived targets available for link resolution.

- [x] Document the default and a stricter path rule; test both against the same backlog fixture.

## Acceptance Criteria

- [x] Without a path override, an active item with no inbound links does not fail the warning gate, and a link to an archived item still resolves without auditing its contents.

- [x] A stricter rule reports a violation in the matching directory and fails at the configured threshold; the same condition in an unmatched sibling retains its default result.

- [x] An invalid rule produces a configuration error rather than silently weakening the gate.

## Relationships

- `depends_on`: `work-item:60539`
