---
$schema: schemas/work-management/frontmatter/record.json
id: record:e3c-wi-60539-test
title: WI-60539 built CLI and repository validation
summary: WI-60539 built CLI and repository validation
type: record
subtype: test-result
lifecycle: active
status: ready
status_reason: recorded
links:
  supporting_reference:
    - https://github.com/calan-co/doc-vader/commit/222dee6621a02c59d7f5a81c5a212177341c9322
    - https://github.com/calan-co/doc-vader/actions/runs/47195209912
---

## Recorded At

2026-12-03T20:25:36.758Z

## Outcome

pass

## Observation

At implementation head 222dee6621a02c59d7f5a81c5a212177341c9322 the local full suite passed (786 passed, 2 skipped). The Node 22 built CLI transition and PR-scope suites passed 24/24. Build, typecheck, docs lint, backlog error and CI gates, schema policy, changeset and hook-backed push succeeded. This is test evidence, not independent review or approval.

## Subject References

- wi-60539
- claim-sha256:32908f8257afe15d083ab196966f019b2a15ab2968bcc318dc57a970b9d67368
- wi:60539

## Supporting References

- https://github.com/calan-co/doc-vader/commit/222dee6621a02c59d7f5a81c5a212177341c9322
- https://github.com/calan-co/doc-vader/actions/runs/47195209912

## Notes

- Verified PR scope: {"pr":"https://github.com/calan-co/doc-vader/pull/134","prId":5633734977,"repoId":1095948626,"source":"pilot-readiness/e3-work-set-implementation","head":"222dee6621a02c59d7f5a81c5a212177341c9322","target":"staging","base":"9658f62ab728726c77c25da02bb6bbfb4dcb3696","inputs":[".changeset/work-set.md","backlog/60539-set-canonical-work-item-state.md","cli/doc-vader.ts","lib/runtime/sqlite-json.ts","lib/task/record.ts","lib/task/transition.ts","lib/work-management/state-transition-evaluator.ts","lib/work-management/transition-profile.ts","lib/work/command-inventory.ts","lib/work/pull-request-scope.ts","lib/work/set-state.ts","schemas/work-management/contracts/work-item-structure.json","schemas/work-management/support/transition-profile.schema.json","schemas/work-management/workflows/default/transition-profile.json","tests/claim-command.test.ts","tests/helper/published-work-pr.ts","tests/task-command.test.ts","tests/work-pr-scope.test.ts","tests/work-set.test.ts"],"outputs":["backlog/60539-set-canonical-work-item-state.md","backlog/records/record-e3c-wi-60539-test.md"],"digest":"b53b2c7f8996f1a551378c82c08c130c2dec153d299c24b653f0ff495936f944"}
