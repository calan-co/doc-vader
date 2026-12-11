---
$schema: schemas/work-management/frontmatter/record.json
id: record:wi-60541-final-terminal-validation
title: WI-60541 final Node 22 terminal validation
summary: WI-60541 final Node 22 terminal validation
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

2026-12-10T19:23:26.252Z

## Outcome

pass

## Observation

Current preterminal PR head validates the Node 22 SQLite warning remediation: atomic-write failures keep stderr parseable JSON while unrelated warnings remain emitted.

## Subject References

- wi-60541
- claim-sha256:e3034da660e01154eddc60b0682ac5387aac645b621e352d61fa8c1fb8942ccf

## Findings

- pnpm run typecheck and pnpm run test passed.
- Node 22.22.2 focused work-patch regression passed (17 tests).
- Only the exact SQLite ExperimentalWarning is suppressed; OtherWarning remains on stderr.
- Current preterminal head carries the canonical completed-to-running rollback receipt.

## Artifact References

- /tmp/wi60541-final-typecheck.log
- /tmp/wi60541-final-test.log
- /tmp/wi60541-final-node22-work-patch.log
- /tmp/wi60541-final-node22-warning.stderr
- /tmp/wi60541-docs-final-rollback.log
- /tmp/wi60541-backlog-final-rollback.log

## Supporting References

- https://github.com/calan-co/doc-vader/pull/170

## Notes

- Final preterminal evidence for the receipt-producing completion.
- Verified PR scope: {"pr":"https://github.com/calan-co/doc-vader/pull/170","prId":5753893326,"repoId":1095948626,"source":"pilot-readiness/wi60541-no-lock-recreation","head":"5672e3830197b41e0c2105263f50976c64aac9fa","target":"staging","base":"8f8579bccc89b0dcef2f785f50f7a2f7a8074433","inputs":[".changeset/work-patch-metadata.md","backlog/60541-author-schema-aware-work-item-metadata.md","backlog/audit/auditing-backlog-report.json","backlog/records/record-wi-60541-node22-json-stderr.md","backlog/records/record-wi-60541-validation-0293f6c.md","backlog/records/record-wi-60541-validation-16e3763.md","backlog/records/record-wi-60541-validation-3549afb.md","backlog/records/record-wi-60541-validation-b2996f5.md","backlog/records/record-wi-60541-validation-c1acba0.md","backlog/records/record-wi-60541-validation-d067c2e.md","cli/doc-vader.ts","lib/runtime/sqlite-json.ts","lib/task/transition.ts","lib/work-management/index.ts","lib/work/atomic-write.ts","lib/work/command-inventory.ts","lib/work/patch-metadata.ts","lib/work/pull-request-scope.ts","lib/work/set-state.ts","schemas/work-management/contracts/work-item-structure.json","tests/work-patch.test.ts","tests/work-pr-scope.test.ts"],"outputs":["backlog/60541-author-schema-aware-work-item-metadata.md","backlog/records/record-wi-60541-final-terminal-validation.md"],"digest":"a85defc16611d908e189b3fecf11496095e3002fe5fa4b0b8231056e6d25160f"}
