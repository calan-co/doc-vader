---
$schema: schemas/work-management/frontmatter/record.json
id: record:wi60552-c2-final-1d8b3741
title: WI-60552 C2 exact-head validation
summary: WI-60552 C2 exact-head validation
type: record
subtype: test-result
lifecycle: active
status: ready
status_reason: recorded
links:
  supporting_reference:
    - https://github.com/calan-co/doc-vader/pull/162
    - https://github.com/calan-co/doc-vader/commit/1d8b3741ad8bc6b455d0c0c45aee2718010b93ed
    - https://github.com/calan-co/doc-vader/actions/runs/48208470664
---

## Recorded At

2026-12-09T02:18:46.259Z

## Outcome

passed

## Observation

C2 decouples protected-PR Record, canonical lifecycle, and linked recovery verification from legacy path/scope lock-audit authority while retaining active claim lineage, exact provider PR base/head/digest verification, pinned evidence, stale-write checks, and atomic writes.

## Subject References

- wi-60552
- claim-sha256:5f073f4059fe780825187d5624bd91264d805bbd561e9c316dc4bd489bf42712
- wi:60552

## Findings

- Exact-head CI passed lint, typecheck, build, documentation checks, work-item checks, and all Node 22/24 Ubuntu/macOS test jobs.
- Full local suite passed: 83 files, 877 tests passed, 2 skipped.
- Independent exact-head review approved after restoring the historical Record coverage audit regression; protected PR Record, terminal lifecycle, and linked recovery no-lock regressions remain covered.

## Artifact References

- lib/work/pull-request-scope.ts
- lib/task/record.ts
- lib/task/transition.ts
- lib/work/set-state.ts
- lib/task/recover.ts
- tests/work-pr-scope.test.ts
- tests/task-command.test.ts

## Supporting References

- https://github.com/calan-co/doc-vader/pull/162
- https://github.com/calan-co/doc-vader/commit/1d8b3741ad8bc6b455d0c0c45aee2718010b93ed
- https://github.com/calan-co/doc-vader/actions/runs/48208470664

## Notes

- Legacy audit APIs and unlinked recovery remain outside C2 for later C3/C4 cuts.
- The pre-terminal Work-item merge gate is expected to fail until canonical completion; it is not a code-validation failure.
- Verified PR scope: {"pr":"https://github.com/calan-co/doc-vader/pull/162","prId":5724788718,"repoId":1095948626,"source":"pilot-readiness/wi60552-pr-evidence-lifecycle-execution","head":"392d0c6e0f4b4d9e5149410bfaef853d697458e6","target":"staging","base":"dbcfbf0c9ad357197474dddcd8c23f1a205bbb9b","inputs":[".changeset/decouple-protected-pr-scope-from-lock-audits.md","backlog/60552-decouple-protected-pr-evidence-lifecycle-from-legacy-lock-audits.md","lib/task/record.ts","lib/task/recover.ts","lib/task/transition.ts","lib/work/pull-request-scope.ts","lib/work/set-state.ts","tests/task-command.test.ts","tests/work-pr-scope.test.ts"],"outputs":["backlog/60552-decouple-protected-pr-evidence-lifecycle-from-legacy-lock-audits.md","backlog/records/record-wi60552-c2-final-1d8b3741.md"],"digest":"54f31777cf02d8e188626554a553eb634b0705b43221c39a28fa185103d736a3"}
