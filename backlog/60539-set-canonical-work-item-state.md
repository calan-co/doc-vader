---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60539
title: Set canonical Work Item state with transition receipts
type: work-item
subtype: task
lifecycle: active
status: running
status_reason: implementation
priority: critical
links:
  depends_on:
    - '[[60538-add-template-backed-dv-create]]'
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/134
tags:
  - afk
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60539
    at: '2026-12-03T07:56:12.205Z'
    before_sha256: 34deb61ef15cd194884185bf705a0790f3fc513cd8caac1ea65be7da708c7ce0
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
  - item: wi:60539
    at: '2026-12-03T19:33:41.018Z'
    before_sha256: 6fa650245a0a995a5acdbfce91693318cc5d0b43d3a3ef30ef3b083daf5d2dc7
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
    claim_sha256: 32908f8257afe15d083ab196966f019b2a15ab2968bcc318dc57a970b9d67368
---

## Goal

Implement dv work set with profile-governed admission, claim-bound execution and terminal transitions, and a durable same-item receipt.

## Tasks

- [ ] Validate the unique canonical target, schema, transition profile, and authority.

- [ ] Serialize writers and verify atomic replacement of state and receipt.

- [ ] Exercise the built CLI, validate gates, and submit for independent review.

## Acceptance Criteria

- [ ] Only an exact approved draft-to-ready admission can proceed without an execution claim.

- [ ] Pre-commit failure leaves canonical bytes intact; failed verification identifies a committed change.

- [ ] Success and failure emit machine-readable results and preserve unrelated data and body.

## Relationships

- `depends_on`: `work-item:60538`
