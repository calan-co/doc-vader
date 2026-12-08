---
$schema: schemas/work-management/frontmatter/record.json
id: record:wi-60551-validation
title: WI-60551 canonical terminal rollback validation
summary: WI-60551 canonical terminal rollback validation
type: record
subtype: test-result
lifecycle: active
status: ready
status_reason: recorded
---

## Recorded At

2026-12-08T05:39:46.364Z

## Outcome

passed

## Observation

The public dv wi set regression now rolls completed/completed back to running/reverting-for-pr-workflow with an active claim, a receipt bound to the prior bytes and claim token, preserved historical receipts, and no completed_date.

## Subject References

- wi-60551
- claim-sha256:5475303a76f7b77afbed6491b6e8a31d4808d2bec7e1335d228e259e10c9c9a8
- wi:60551

## Findings

- pnpm exec vitest run tests/work-set.test.ts tests/work-pr-scope.test.ts passed (110 tests).
- pnpm run typecheck, pnpm run docs:lint, pnpm run backlog:validate, and pnpm run backlog:validate:ci passed.

## Artifact References

- tests/work-set.test.ts
- tests/work-pr-scope.test.ts
- lib/work/set-state.ts
- schemas/work-management/workflows/default/transition-profile.json

## Notes

- PR #160 carries the protected-merge review and CI evidence.
- WI-60550 and PR #159 were not edited by this repair lane.
- Verified PR scope: {"pr":"https://github.com/calan-co/doc-vader/pull/160","prId":5706394189,"repoId":1095948626,"source":"pilot-readiness/wi60551-terminal-rollback-repair","head":"d57b1c317b05106b3f0788e76fb832bdbbd1e0cf","target":"staging","base":"f69c777eb38a4af538907943679cba8b768823cd","inputs":[".changeset/wi60551-terminal-rollback.md","backlog/60551-repair-canonical-terminal-rollback-for-protected-pr-workflow.md","backlog/audit/auditing-backlog-report.json","lib/work/set-state.ts","schemas/work-management/workflows/default/transition-profile.json","tests/work-set.test.ts"],"outputs":["backlog/60551-repair-canonical-terminal-rollback-for-protected-pr-workflow.md","backlog/records/record-wi-60551-validation.md"],"digest":"93f950ea958724b55998e81fddce16418889f7e5a24f25c09c22ed847e055a3e"}
