---
$schema: schemas/work-management/frontmatter/record.json
id: record:wi60548-pr155-node22-tests
title: WI60548 Node 22 macOS CLI test results on PR 155
summary: WI60548 Node 22 macOS CLI test results on PR 155
type: record
subtype: test-result
lifecycle: active
status: ready
status_reason: recorded
links:
  supporting_reference:
    - https://github.com/calan-co/doc-vader/pull/155
    - https://github.com/calan-co/doc-vader/actions/runs/47769196184/job/146467818254
---

## Recorded At

2026-12-07T22:51:50.608Z

## Outcome

pass

## Observation

On PR 155 head 7b3b66774d199596fdded94bbfc7e11975e2539d, Node 22 and 24 tests on macOS and Ubuntu and the build passed. This is a test-result Record, not a passing terminal gate or merge. Both Work Item gates still reported missing completed status/date and two unchecked Tasks and three unchecked Acceptance Criteria.

## Subject References

- wi-60548
- claim-sha256:dc45d44d302703193a91e4a9b0dba55d83adae872cc69c42f087344cf3fab55c
- wi:60548

## Findings

- The PR 152 baseline 3d7bf180 failed: Record 5.824s against 5s; second Markdown group 30.547s against 30s. Baseline and pre-repair test files match byte-for-byte.
- Compared to 3d7bf180, the first 12 Markdown cases, helper and assertions are unchanged; the second original 12 input/result pairs are identical, ordered, and distributed 6 + 6. The Record body is unchanged. Only its timeout changed to 15s. Independent review approved d035cbc1.
- PR 155 Node 22 macOS job 147028167139: Record 3.711s, Markdown links/reference images 12.845s, Markdown images/historical examples 14.819s (budgets 15s, 30s, 30s).

## Artifact References

- https://github.com/calan-co/doc-vader/actions/runs/47930481850/job/147028167139
- https://github.com/calan-co/doc-vader/actions/runs/47930481850/job/147038400372
- https://github.com/calan-co/doc-vader/actions/runs/47930481850/job/147043639988

## Supporting References

- https://github.com/calan-co/doc-vader/pull/155
- https://github.com/calan-co/doc-vader/actions/runs/47769196184/job/146467818254

## Notes

- Local macOS Node 22.22.2, verified repair committed as d035cbc1: node ./node_modules/vitest/vitest.mjs run tests/task-command.test.ts tests/work-pr-scope.test.ts -t 'creates and links task evidence from a claim payload|checks Markdown audit claims in links and reference images|checks Markdown audit claims in images and historical examples' --reporter=verbose: exit 0; 3 passed in 15.41s; individual durations 2.682s, 6.980s and 7.825s.
- Local macOS Node 22.22.2: node ./node_modules/vitest/vitest.mjs run tests/task-command.test.ts tests/work-pr-scope.test.ts --reporter=verbose: exit 0; all 169 passed in 302.06s. No test skip or retry was introduced. PR 152 and completed WI60545 were not changed.
- Verified PR scope: {"pr":"https://github.com/calan-co/doc-vader/pull/155","prId":5699886400,"repoId":1095948626,"source":"pilot-readiness/wi60548-timeout-repair","head":"7b3b66774d199596fdded94bbfc7e11975e2539d","target":"staging","base":"07d4a8634394ec4a6dd56b047582303059b66f28","inputs":["backlog/60548-stabilize-node22-cli-test-timeouts.md","tests/task-command.test.ts","tests/work-pr-scope.test.ts"],"outputs":["backlog/60548-stabilize-node22-cli-test-timeouts.md","backlog/records/record-wi60548-pr155-node22-tests.md"],"digest":"644a2de6560fb5562659437163ce3f6fbe6f9608cb36ff4a9a30399c20c09163"}
