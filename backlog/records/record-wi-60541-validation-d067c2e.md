---
$schema: schemas/work-management/frontmatter/record.json
id: record:wi-60541-validation-d067c2e
title: WI-60541 exact-head validation passed
summary: WI-60541 exact-head validation passed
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

2026-12-10T12:11:56.766Z

## Outcome

pass

## Observation

Validated published head d067c2eb1da1cc1532f47524968d1b04d7de9428: pnpm run test passed (83 files, 842 tests passed, 2 skipped); docs lint and backlog validation passed.

## Subject References

- wi-60541
- claim-sha256:bbd6f02b9b872e177d4d547420bf59da262403a644e9846223117f2831b8f758

## Findings

- No test failures.

## Artifact References

- /tmp/wi60541-published-head-test.log

## Supporting References

- https://github.com/calan-co/doc-vader/pull/170
- `d067c2eb1da1cc1532f47524968d1b04d7de9428`

## Notes

- Claim-scoped validation evidence for WI-60541.
- Verified PR scope: {"pr":"https://github.com/calan-co/doc-vader/pull/170","prId":5753893326,"repoId":1095948626,"source":"pilot-readiness/wi60541-no-lock-recreation","head":"d067c2ebb5cab3c919c5c8404f6a3705453ea756","target":"staging","base":"8f8579bccc89b0dcef2f785f50f7a2f7a8074433","inputs":[".changeset/work-patch-metadata.md","backlog/60541-author-schema-aware-work-item-metadata.md","backlog/audit/auditing-backlog-report.json","cli/doc-vader.ts","lib/task/transition.ts","lib/work-management/index.ts","lib/work/atomic-write.ts","lib/work/command-inventory.ts","lib/work/patch-metadata.ts","lib/work/pull-request-scope.ts","lib/work/set-state.ts","schemas/work-management/contracts/work-item-structure.json","tests/work-patch.test.ts","tests/work-pr-scope.test.ts"],"outputs":["backlog/60541-author-schema-aware-work-item-metadata.md","backlog/records/record-wi-60541-validation-d067c2e.md"],"digest":"acc36ee9537cc17cc73425fb6536837cf21f07b9193adfa111128c9b14468e5f"}
