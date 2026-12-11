---
$schema: schemas/work-management/frontmatter/record.json
id: record:wi-60541-node22-json-stderr
title: WI-60541 Node 22 JSON stderr remediation validation
summary: WI-60541 Node 22 JSON stderr remediation validation
type: record
subtype: test-result
lifecycle: active
status: ready
status_reason: recorded
links:
  supporting_reference:
    - https://github.com/calan-co/doc-vader/pull/170
---

## Recorded At

2026-12-10T19:09:18.187Z

## Outcome

pass

## Observation

Node 22.22.2 work patch atomic-write failure stderr remains parseable JSON after the node:sqlite ExperimentalWarning is loaded; unrelated warnings remain emitted.

## Subject References

- wi-60541
- claim-sha256:e3034da660e01154eddc60b0682ac5387aac645b621e352d61fa8c1fb8942ccf

## Findings

- pnpm run typecheck and pnpm run test passed.
- Node 22.22.2 focused work-patch regression passed (17 tests).
- Only the exact SQLite ExperimentalWarning is suppressed; OtherWarning remains on stderr.
- pnpm run backlog:validate and pnpm run backlog:validate:ci passed.

## Artifact References

- /tmp/wi60541-typecheck.log
- /tmp/wi60541-test.log
- /tmp/wi60541-node22-work-patch.log
- /tmp/wi60541-node22-warning.stderr
- /tmp/wi60541-backlog-validate.log
- /tmp/wi60541-backlog-validate-ci.log

## Supporting References

- https://github.com/calan-co/doc-vader/pull/170

## Notes

- Claim-scoped evidence for the post-rollback remediation.
- Verified PR scope: {"pr":"https://github.com/calan-co/doc-vader/pull/170","prId":5753893326,"repoId":1095948626,"source":"pilot-readiness/wi60541-no-lock-recreation","head":"ff20d0eea07b9114e8f9f590f5de687c96b5632a","target":"staging","base":"8f8579bccc89b0dcef2f785f50f7a2f7a8074433","inputs":[".changeset/work-patch-metadata.md","backlog/60541-author-schema-aware-work-item-metadata.md","backlog/audit/auditing-backlog-report.json","backlog/records/record-wi-60541-validation-0293f6c.md","backlog/records/record-wi-60541-validation-16e3763.md","backlog/records/record-wi-60541-validation-3549afb.md","backlog/records/record-wi-60541-validation-b2996f5.md","backlog/records/record-wi-60541-validation-c1acba0.md","backlog/records/record-wi-60541-validation-d067c2e.md","cli/doc-vader.ts","lib/runtime/sqlite-json.ts","lib/task/transition.ts","lib/work-management/index.ts","lib/work/atomic-write.ts","lib/work/command-inventory.ts","lib/work/patch-metadata.ts","lib/work/pull-request-scope.ts","lib/work/set-state.ts","schemas/work-management/contracts/work-item-structure.json","tests/work-patch.test.ts","tests/work-pr-scope.test.ts"],"outputs":["backlog/60541-author-schema-aware-work-item-metadata.md","backlog/records/record-wi-60541-node22-json-stderr.md"],"digest":"1744f40c2cf61f4746158a9a4bf87846fab5afb860f382de4963dd056393b17f"}
