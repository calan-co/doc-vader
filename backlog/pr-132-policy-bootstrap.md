---
$schema: schemas/work-management/frontmatter/work-item.json
id: work-item:pr-132-policy-bootstrap-20261202
title: Bootstrap PR #132 Backlog Audit Policy Tracking
summary: Record the authorized one-PR bootstrap exception that attributes the independent-roots and archive-policy change to PR #132.
type: work-item
subtype: task
lifecycle: active
status: completed
status_reason: completed
priority: high
actual: 0
completed_date: '2026-12-02'
links:
  pull_requests:
    - https://github.com/calan-co/doc-vader/pull/132
  evidence:
    - https://github.com/calan-co/doc-vader/actions/runs/46822590581
    - https://github.com/calan-co/doc-vader/actions/runs/46822586858
tags:
  - bootstrap
  - backlog
  - governance
  - pr-132
---

# Bootstrap PR #132 Backlog Audit Policy Tracking

## Goal

Create the one authorized, narrow bootstrap Work Item that truthfully attributes
PR #132's independent-root and archive-validation policy change before the
canonical create command is available.

## Exception Scope

This item applies only to PR #132. It neither bypasses required checks nor
creates a general manual Work Item creation path. The policy change was already
implemented and independently reviewed at exact head
`d7c46caaf7da1ca8a7dcd4a64d40d884f96721ae`; this item supplies its required
canonical PR attribution.

## Tasks

- [x] Record the authorized PR #132-only bootstrap exception.
- [x] Link this active completed Work Item to PR #132.
- [x] Preserve normal required checks, exact-head review, and protected merge
      requirements.

## Acceptance Criteria

- [x] Exactly one active Work Item links PR #132 through `links.pull_requests`.
- [x] The Work Item has completed status, a completion reason/date, and evidence
      links required by the merge gate.
- [x] The exception scope states that no required check or branch protection is
      bypassed.
- [x] The PR still requires passing gates and independent exact-head review
      before protected merge.

## Evidence

- 2026-12-02: Closed as completed with evidence in backlog/audit/auditing-backlog-report.json.
- The linked CI and trusted merge-gate results demonstrate the sole prior
  blocker: missing canonical PR attribution.
- The coordinator ledger records the user-authorized bootstrap exception,
  scope, and rationale.
