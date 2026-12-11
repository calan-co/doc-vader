---
$schema: schemas/work-management/frontmatter/record.json
id: record:wi60555-c4-final-a0c9450
title: WI-60555 C4 exact-head validation
summary: WI-60555 C4 exact-head validation
type: record
subtype: test-result
lifecycle: active
status: ready
status_reason: recorded
links:
  supporting_reference:
    - https://github.com/calan-co/doc-vader/pull/168
    - https://github.com/calan-co/doc-vader/commit/a0c94507d13ff1c9f39beadce5c89738ac56e15d
---

## Recorded At

2026-12-10T07:27:43.664Z

## Outcome

passed

## Observation

C4 removes the retired live path/scope lock CLI, API, schema, store, projection, and claim-gated path authority. Migration 0006 drops retired lock tables and triggers while retaining C3 retirement receipts, claims, execution logs, and manifests.

## Subject References

- wi-60555
- claim-sha256:e04b8e8c4326f0a0804522bfc300c0b3edcb173d07b12720e64d5fcc00887409

## Findings

- Exact implementation CI/review passed at a0c9450.
- Full local suite passed: 82 files, 830 passed, 2 skipped.
- C3 reconciliation integrity and transactional claim-conflict regressions are preserved.

## Artifact References

- cli/doc-vader.ts
- lib/runtime/sqlite-store.ts
- lib/runtime/entity-schemas.ts
- lib/work/projection.ts
- lib/task/claims.ts
- tests/runtime-sqlite-store.test.ts

## Supporting References

- https://github.com/calan-co/doc-vader/pull/168
- https://github.com/calan-co/doc-vader/commit/a0c94507d13ff1c9f39beadce5c89738ac56e15d

## Notes

- Terminal-head CI, independent review, and protected merge remain required before downstream closure.
- Verified PR scope: {"pr":"https://github.com/calan-co/doc-vader/pull/168","prId":5741883463,"repoId":1095948626,"source":"pilot-readiness/wi60555-c4-execution","head":"84faac7f91f921ee69378808c79a7ce367aaabd7","target":"staging","base":"2327a426e9900a702d5969ca19efcfe4c8e0db16","inputs":[".changeset/remove-legacy-lock-command.md",".dv/templates/reference/task/sandcastle-prompt.md.tpl","backlog/60555-remove-retired-legacy-runtime-lock-surface.md","cli/doc-vader.ts","lib/runtime/entity-schemas.ts","lib/runtime/index.ts","lib/runtime/scope-locks.ts","lib/runtime/sqlite-store.ts","lib/task/claims.ts","lib/task/ready.ts","lib/task/record.ts","lib/task/recover.ts","lib/task/recovery-state.ts","lib/task/runtime.ts","lib/task/show.ts","lib/task/status.ts","lib/task/transition.ts","lib/work-management/index.ts","lib/work/index.ts","lib/work/projection.ts","lib/work/pull-request-scope.ts","lib/work/set-state.ts","tests/backlog-scan.test.ts","tests/canonical-task-model.test.ts","tests/claim-command.test.ts","tests/fixtures/work-graph-uac/expected/edges.json","tests/fixtures/work-graph-uac/expected/export.dot","tests/fixtures/work-graph-uac/expected/export.json","tests/fixtures/work-graph-uac/expected/summary.txt","tests/helpers/work-graph-uac-fixture.ts","tests/lock-command.test.ts","tests/runtime-entity-schemas.test.ts","tests/runtime-scope-locks.test.ts","tests/runtime-sqlite-store.test.ts","tests/task-command.test.ts","tests/work-command-authority.test.ts","tests/work-graph-uac-review.test.ts","tests/work-management.test.ts","tests/work-pr-scope.test.ts","tests/work-projection.test.ts","tests/work-set.test.ts"],"outputs":["backlog/60555-remove-retired-legacy-runtime-lock-surface.md","backlog/records/record-wi60555-c4-final-a0c9450.md"],"digest":"121b10bb062fcda02454b376329fbee29ad4887db9b3e53379343af13f98e4d3"}
