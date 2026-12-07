---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60548
title: Stabilize two built-CLI test timeouts on Node 22 macOS
type: work-item
subtype: bug
lifecycle: active
status: running
status_reason: implementation
priority: high
links:
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/155
  evidence:
    - '[[record-20261207-111338-60548]]'
    - '[[record-wi60548-pr155-node22-tests]]'
tags:
  - afk
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60548
    at: '2026-12-07T11:16:34.387Z'
    before_sha256: 040ee3e6cc5dde83f0417ed60f9103349e8d74154ebb098c5b581002ded8f211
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
  - item: wi:60548
    at: '2026-12-07T20:41:24.644Z'
    before_sha256: 08229c76ca45400afdeb0969573f2454c9b0f8f210d31809d2973473b352e8ba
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
    claim_sha256: dc45d44d302703193a91e4a9b0dba55d83adae872cc69c42f087344cf3fab55c
---

## Goal

Keep the Markdown audit and claim-backed Record checks within their individual test budgets on Node 22 macOS without changing what they verify.

## Background

- The [Node 22 macOS CI job](https://github.com/calan-co/doc-vader/actions/runs/47769196184/job/146467818254) failed on [PR #152](https://github.com/calan-co/doc-vader/pull/152) at `3d7bf180`. The second Markdown-only group exceeded its aggregate 30-second budget across 12 serial built-CLI cases; the separate claim-backed Record test timed out at the default budget.

## Tasks

- [x] In `tests/work-pr-scope.test.ts:483`, split only the second Markdown-only group (links, images and historical examples) into two named tests: cases 1–6, then 7–12. Use the same helper and retain the existing 30-second timeout on each resulting test.

- [x] In `tests/task-command.test.ts:4625`, set a 15-second timeout only on ‘creates and links task evidence from a claim payload’, matching the nearby real claim/Record tests. Leave its body unchanged.

## Acceptance Criteria

- [x] Compare against `3d7bf180`: the first Markdown group is untouched; all 12 cases in the second run exactly once, in their original order, with the same inputs, expected outcomes, assertions and serial built-CLI calls.

- [x] On Node 22 macOS, run the three affected tests by name, then both test files. Record the commands, durations and results; each Markdown half must pass within 30 seconds and the Record test within 15 seconds.

- [x] Limit implementation to those two test edits. Do not change global, default or workflow timeouts; skip or retry tests; weaken assertions; or optimize the helper, fixtures or production code. Leave PR #152 and completed WI60545 unchanged.

## Relationships

- `targets`: `work-item:60545` Note: Follow-up to its Markdown test split, not a dependency or a reopening.
