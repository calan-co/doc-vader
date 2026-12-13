---
$schema: schemas/work-management/frontmatter/work-item.json
id: wi-60559
title: Reject invalid claims for canonical terminal rollback
type: work-item
subtype: bug
lifecycle: active
status: running
status_reason: implementation
priority: high
tags:
  - afk
  - bug
  - work-management
$content_schema: schemas/work-management/content/work-item.json
transition_receipts:
  - item: wi:60559
    at: '2026-12-13T04:48:32.302Z'
    before_sha256: 4c0ecfae5139edb4756972dcc0381a8678a10b0bc26268278ebffc3921ff05bb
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

Reject completed, missing, and released claim tokens before a completed Work Item can return to running for reverting-for-pr-workflow, while preserving append-only runtime audit.

## Background

- This is the narrow successor to WI-60551 for defect ttr-c9a22543; WI-60551 remains completed and must not be reopened.

- The canonical completed-to-running reverting-for-pr-workflow path must validate the supplied claim against runtime state before any item or runtime mutation.

## Tasks

- [ ] Add the red public regression: a released success token for completed-to-running reverting-for-pr-workflow fails with WORK_SET_INVALID_CLAIM and leaves the item and runtime unchanged.

- [ ] Reject completed, missing, and released claim tokens for that transition without changing its valid active-claim behavior.

- [ ] Preserve append-only runtime audit and validate the focused regression plus backlog governance.

## Acceptance Criteria

- [ ] A released success token must fail WORK_SET_INVALID_CLAIM for completed-to-running reverting-for-pr-workflow, with unchanged item bytes and runtime state.

- [ ] Completed, missing, and released claim tokens are rejected before writes; an active valid claim retains the canonical rollback behavior.

- [ ] Runtime audit remains append-only; no historical receipt or runtime audit entry is rewritten or removed.

## Relationships

- `depends_on`: `work-item:60551`

## Scope

### Success Criteria

- Claim validation only for completed-to-running reverting-for-pr-workflow.

### Non-Goals

- Reopening or editing WI-60551.

- Broad claim lifecycle or runtime audit redesign.

- Admission, claim, implementation, or pull-request work for this draft.

## Testing

### Strategy

Start with the exact public CLI red regression, then validate the created draft with documentation and backlog checks.

### Scenarios

- Released success token fails WORK_SET_INVALID_CLAIM with unchanged item/runtime.

- Completed and missing tokens fail before writes.

- Active claim rollback retains append-only audit.
