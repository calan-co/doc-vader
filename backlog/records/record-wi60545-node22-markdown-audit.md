---
$schema: schemas/work-management/frontmatter/record.json
id: record:wi60545-node22-markdown-audit
title: WI60545 Node 22 Markdown audit test results
summary: WI60545 Node 22 Markdown audit test results
type: record
subtype: test-result
lifecycle: active
status: ready
status_reason: recorded
---

## Recorded At

2026-12-06T08:04:59.347Z

## Outcome

pass

## Observation

PR146 head 3dea02270056ea66ad66334053bf35f342d97258 passed the Node 22 Ubuntu and macOS test jobs in CI run 47624382747. This records test results, not Work Item completion.

## Subject References

- wi-60545
- claim-sha256:288c5464fa91544ab91de0e82fb01b78b205ee8329673983ea61004a7019882e
- wi:60545

## Findings

- Baseline 1e9129ca1e7d75820abfa4174102a54448f80aab: CI run 47620217364 on Ubuntu, Node v22.23.5, ran pnpm run build && pnpm run test -- --run && pnpm run test:uat. The original Markdown audit test took 32,452 ms, exceeded its 30,000 ms timeout, and the job exited 1 before UAT.
- At that same baseline on local Node v22.23.5, pnpm run build exited 0. pnpm exec vitest run tests/work-pr-scope.test.ts -t 'does not let a passing Record mask an explicit Markdown audit claim' --reporter=verbose exited 0 (15,482 ms); the CI timeout did not reproduce locally.
- Commit 3dea02270056ea66ad66334053bf35f342d97258 changed only tests/work-pr-scope.test.ts. Comparing its two case lists to the original showed the same 24 input/expected-result pairs in order, split 12 + 12. The serial real-CLI helper, exit-status and diagnostic assertions, and 30,000 ms timeout were unchanged.
- On local Node v22.23.5, pnpm exec vitest run tests/work-pr-scope.test.ts -t 'checks Markdown audit claims' --reporter=verbose exited 0. The headings/lists/quotes group took 8,112 ms; the links/images/historical examples group took 10,680 ms. Neither group was skipped or retried.
- pnpm exec vitest run tests/work-pr-scope.test.ts exited 0: 91/91 passed. pnpm run build and pnpm run test -- --run exited 0: 83 files passed, 870 tests passed, 2 skipped. Local pnpm run test:uat initially exited 1 because the harness invoked the standalone pnpm binary as JavaScript; using Node v22.23.5 with pnpm 11.9.0's JS entry (pnpm.cjs run test:uat) exited 0: 1 scenario and 6 steps passed.
- Both Node 22 CI jobs at the repaired head completed the build, unit and UAT command chain with exit 0: https://github.com/calan-co/doc-vader/actions/runs/47624382747. Baseline failure: https://github.com/calan-co/doc-vader/actions/runs/47620217364.

## Notes

- Verified PR scope: {"pr":"https://github.com/calan-co/doc-vader/pull/146","prId":5660634464,"repoId":1095948626,"source":"pilot-readiness/wi60544-pr-base-recovery","head":"3dea02270056ea66ad66334053bf35f342d97258","target":"staging","base":"6b198b5c17acaf8b2e2c4e5209bc8da50be66c91","inputs":[".changeset/pin-linked-recovery.md","backlog/60544-pin-linked-pr-base-for-work-recovery.md","backlog/60545-split-node22-markdown-audit-test-budget.md","backlog/records/record-wi60544-pr146-recovery-tests.md","cli/doc-vader.ts","lib/task/recover.ts","lib/work-management/frontmatter-lint.ts","lib/work-management/index.ts","lib/work/pull-request-scope.ts","tests/work-pr-scope.test.ts"],"outputs":["backlog/60545-split-node22-markdown-audit-test-budget.md","backlog/records/record-wi60545-node22-markdown-audit.md"],"digest":"9c2227aef3f6cc074bb400a03ac0ed2b00160f5024e62bc8598a30093fd2f453"}
