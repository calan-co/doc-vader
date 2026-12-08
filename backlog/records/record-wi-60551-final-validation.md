---
$schema: schemas/work-management/frontmatter/record.json
id: record:wi-60551-final-validation
title: WI-60551 exact-head canonical rollback validation
summary: WI-60551 exact-head canonical rollback validation
type: record
subtype: test-result
lifecycle: active
status: ready
status_reason: recorded
---

## Recorded At

2026-12-08T06:31:19.378Z

## Outcome

passed

## Observation

At exact PR head b21707890db2f48ddec44a9df85277261b1bc86f, the canonical completed/completed rollback accepts only running/reverting-for-pr-workflow with an active claim, preserves the receipt chain, and removes completed_date. Legacy review rollback rejects that protected-PR reason.

## Subject References

- wi-60551
- claim-sha256:5475303a76f7b77afbed6491b6e8a31d4808d2bec7e1335d228e259e10c9c9a8
- wi:60551

## Findings

- Focused work-set and work-pr-scope suite passed: 111 tests.
- Full suite at exact head passed: 83 files, 877 passed, 2 skipped (879 total).
- pnpm run typecheck, pnpm run docs:lint, pnpm run backlog:validate, and pnpm run backlog:validate:ci passed.

## Artifact References

- tests/work-set.test.ts
- tests/work-pr-scope.test.ts
- lib/work/set-state.ts
- schemas/work-management/workflows/default/transition-profile.json

## Notes

- The canonical rollback integration test has an explicit 15-second local timeout for spawned CLI and runtime-claim setup.
- PR #160 required CI and protected merge remain required.
- WI-60550 and PR #159 were not edited by this repair lane.
- Verified PR scope: {"pr":"https://github.com/calan-co/doc-vader/pull/160","prId":5706394189,"repoId":1095948626,"source":"pilot-readiness/wi60551-terminal-rollback-repair","head":"b21707890db2f48ddec44a9df85277261b1bc86f","target":"staging","base":"f69c777eb38a4af538907943679cba8b768823cd","inputs":[".changeset/wi60551-terminal-rollback.md","backlog/60551-repair-canonical-terminal-rollback-for-protected-pr-workflow.md","backlog/audit/auditing-backlog-report.json","backlog/records/record-wi-60551-validation.md","lib/work/set-state.ts","schemas/work-management/workflows/default/transition-profile.json","tests/work-set.test.ts"],"outputs":["backlog/60551-repair-canonical-terminal-rollback-for-protected-pr-workflow.md","backlog/records/record-wi-60551-final-validation.md"],"digest":"fc029fd675646dc21a71cf35d01c96cd928e2eb884adb14af4b8b54a81f0be7d"}
