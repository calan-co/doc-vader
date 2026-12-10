---
$schema: schemas/work-management/frontmatter/record.json
id: record:wi-60541-validation-b2996f5
title: WI-60541 whole-links allowlist validation
summary: WI-60541 whole-links allowlist validation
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

2026-12-10T15:43:34.593Z

## Outcome

pass

## Observation

Validated published head b2996f5357b03984dfadd10bb58999c4676f637c: pnpm run test passed (83 files, 849 passed, 2 skipped), including rejection of whole /links replacement that omits depends_on.

## Subject References

- wi-60541
- claim-sha256:31431a93aad6d8d8530b6ae5dbfc2b8106ae4b1f050d31b1fded1012fa801c8b

## Findings

- No validation failures.

## Artifact References

- /tmp/wi60541-final-whole-links-head-test.log
- /tmp/wi60541-whole-links-docs.log
- /tmp/wi60541-whole-links-backlog.log
- /tmp/wi60541-whole-links-ci.log

## Supporting References

- https://github.com/calan-co/doc-vader/pull/170

## Notes

- Claim-scoped final pre-terminal evidence for WI-60541.
- Verified PR scope: {"pr":"https://github.com/calan-co/doc-vader/pull/170","prId":5753893326,"repoId":1095948626,"source":"pilot-readiness/wi60541-no-lock-recreation","head":"b2996f5357b03984dfadd10bb58999c4676f637c","target":"staging","base":"8f8579bccc89b0dcef2f785f50f7a2f7a8074433","inputs":[".changeset/work-patch-metadata.md","backlog/60541-author-schema-aware-work-item-metadata.md","backlog/audit/auditing-backlog-report.json","backlog/records/record-wi-60541-validation-0293f6c.md","backlog/records/record-wi-60541-validation-16e3763.md","backlog/records/record-wi-60541-validation-3549afb.md","backlog/records/record-wi-60541-validation-c1acba0.md","backlog/records/record-wi-60541-validation-d067c2e.md","cli/doc-vader.ts","lib/task/transition.ts","lib/work-management/index.ts","lib/work/atomic-write.ts","lib/work/command-inventory.ts","lib/work/patch-metadata.ts","lib/work/pull-request-scope.ts","lib/work/set-state.ts","schemas/work-management/contracts/work-item-structure.json","tests/work-patch.test.ts","tests/work-pr-scope.test.ts"],"outputs":["backlog/60541-author-schema-aware-work-item-metadata.md","backlog/records/record-wi-60541-validation-b2996f5.md"],"digest":"271193535e10a78e4fd08ab1ef60b2fbbc2305923b73e73c33cceed4836f7203"}
