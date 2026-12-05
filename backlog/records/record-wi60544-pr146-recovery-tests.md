---
$schema: schemas/work-management/frontmatter/record.json
id: record:wi60544-pr146-recovery-tests
title: WI60544 linked PR recovery validation
summary: WI60544 linked PR recovery validation
type: record
subtype: test-result
lifecycle: active
status: ready
status_reason: recorded
---

## Recorded At

2026-12-05T08:47:48Z

## Outcome

pass

## Observation

At PR146 head 7d239db12c062c16f66728c9f9f4254cd89615e5, the CI test matrix passed on Node 22 and 24 on both Ubuntu and macOS. Build, typecheck, lint, changeset and hygiene checks passed. The Work Item completion gate is separate from these test results.

## Subject References

- wi-60544
- claim-sha256:a0c57659dd29c62cee3916687104037438a0d8f9e7026c904c8ad9030b0ba606
- wi:60544

## Findings

- Local Node 22 suite: 83 files passed, 852 tests passed and 2 skipped. Packaged UAT: 1 scenario and 6 steps passed.
- Dry-run and real recovery tests verified the staging PR input set plus mandatory outputs. Refusal tests checked that invalid or drifting evidence did not reclaim the interrupted execution.
- The LF-to-CRLF and CRLF-to-LF regressions verified terminal refusal without a completion log; the JSON error code remained parseable on Node 22.

## Notes

- Verified PR scope: {"pr":"https://github.com/calan-co/doc-vader/pull/146","prId":5660634464,"repoId":1095948626,"source":"pilot-readiness/wi60544-pr-base-recovery","head":"7d239db12c062c16f66728c9f9f4254cd89615e5","target":"staging","base":"6b198b5c17acaf8b2e2c4e5209bc8da50be66c91","inputs":[".changeset/pin-linked-recovery.md","backlog/60544-pin-linked-pr-base-for-work-recovery.md","cli/doc-vader.ts","lib/task/recover.ts","lib/work-management/index.ts","lib/work/pull-request-scope.ts","tests/work-pr-scope.test.ts"],"outputs":["backlog/60544-pin-linked-pr-base-for-work-recovery.md","backlog/records/record-wi60544-pr146-recovery-tests.md"],"digest":"769893d7490e9b6d9df5c2aadc913fac579192029c0733a7db93ef4dbf4068fd"}
