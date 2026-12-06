---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60545
title: Split the serial Markdown audit cases within the Node 22 test budget
type: work-item
subtype: bug
lifecycle: active
status: running
status_reason: implementation
priority: high
links:
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/146
  evidence:
    - '[[record-wi60545-node22-markdown-audit]]'
tags:
  - afk
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60545
    at: '2026-12-06T07:15:15.935Z'
    before_sha256: 09d1a6c942f07fc288e09009459dfef038f2bd9b436f3b5553ab502a7bb6d31f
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
  - item: wi:60545
    at: '2026-12-06T07:24:42.473Z'
    before_sha256: 0078952952bd6ecc5a8c5b26fa48f87ca94523931662c84024cd91d8182c463a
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
    claim_sha256: 288c5464fa91544ab91de0e82fb01b78b205ee8329673983ea61004a7019882e
---

## Goal

Keep the 24 real CLI Markdown audit cases at tests/work-pr-scope.test.ts:464 within the existing 30-second per-test budget on Node 22 without changing what they verify.

## Tasks

- [x] On Node 22, build the CLI and run the original named test on PR head 1e9129ca. Capture its timeout, command, Node version and elapsed time as the baseline.

- [x] Split the ordered case list into two named tests of 12 cases each. Use checkMarkdownClaims in both, keeping the real CLI calls serial and each timeout at 30_000 ms.

- [x] Compare the combined case lists and expected outcomes to the baseline. Run both tests by name, the whole work-pr-scope test file, then the CI build, unit and UAT commands on Node 22.

## Acceptance Criteria

- [x] All 24 original input/expected-result pairs execute exactly once in their original order; the helper, status checks and terminal-error diagnostic assertions are unchanged.

- [x] Both named tests pass within 30 seconds each on Node 22 without mocks, retries, skips, parallel CLI execution or increases to local or global timeouts.

- [x] Record the before/after SHAs, commands, exit statuses, per-test durations and suite results as implementation evidence. The repair changes only test grouping, not production behavior or completed WI60544.

## Relationships

- `targets`: `work-item:60544` Note: Follow-up for its PR test suite; does not reopen the completed item.
