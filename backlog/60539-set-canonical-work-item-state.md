---
type: work-item
$schema: schemas/work-management/frontmatter/work-item.json
$content_schema: schemas/work-management/content/work-item.json
lifecycle: active
status: ready
status_reason: prioritized
id: wi-60539
title: Set canonical Work Item state with transition receipts
priority: critical
subtype: task
tags: [afk]
links:
  depends_on:
    - '[[60538-add-template-backed-dv-create]]'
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
