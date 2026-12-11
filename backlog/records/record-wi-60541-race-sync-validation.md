---
$schema: schemas/work-management/frontmatter/record.json
id: record:wi-60541-race-sync-validation
title: WI-60541 Node 22 race synchronization validation
summary: WI-60541 Node 22 race synchronization validation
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

2026-12-10T21:27:13.492Z

## Outcome

pass

## Observation

The patch-race test now gives only its preload-start signal a bounded five-second budget and a matching test-local timeout; no suite-wide timeout changed.

## Subject References

- wi-60541
- claim-sha256:e3034da660e01154eddc60b0682ac5387aac645b621e352d61fa8c1fb8942ccf

## Findings

- CI timed out before the preload wrote rename-started while subprocess-heavy test files ran concurrently, so the failed synchronization is child startup scheduling rather than the intentional 1.5-second rename hold.
- The default file wait remains one second; only the intentional patch-CAS race supplies the five-second budget.
- pnpm run typecheck, the full work-patch file, and pnpm test passed.

## Artifact References

- /tmp/pr170-ci-48627957825.log
- /tmp/wi60541-race-docs-lint.log
- /tmp/wi60541-race-typecheck.log
- /tmp/wi60541-race-work-patch.log
- /tmp/wi60541-race-full-test.log

## Supporting References

- https://github.com/calan-co/doc-vader/pull/170

## Notes

- Validated commit cd554b7f on pilot-readiness/wi60541-no-lock-recreation after the canonical completed-to-running rollback receipt.
- Verified PR scope: {"pr":"https://github.com/calan-co/doc-vader/pull/170","prId":5753893326,"repoId":1095948626,"source":"pilot-readiness/wi60541-no-lock-recreation","head":"cd554b7ffacb8250fa6863ac30a91a544fd424d8","target":"staging","base":"8f8579bccc89b0dcef2f785f50f7a2f7a8074433","inputs":[".changeset/work-patch-metadata.md","backlog/60541-author-schema-aware-work-item-metadata.md","backlog/audit/auditing-backlog-report.json","backlog/records/record-wi-60541-final-terminal-validation.md","backlog/records/record-wi-60541-node22-json-stderr.md","backlog/records/record-wi-60541-validation-0293f6c.md","backlog/records/record-wi-60541-validation-16e3763.md","backlog/records/record-wi-60541-validation-3549afb.md","backlog/records/record-wi-60541-validation-b2996f5.md","backlog/records/record-wi-60541-validation-c1acba0.md","backlog/records/record-wi-60541-validation-d067c2e.md","cli/doc-vader.ts","lib/runtime/sqlite-json.ts","lib/task/transition.ts","lib/work-management/index.ts","lib/work/atomic-write.ts","lib/work/command-inventory.ts","lib/work/patch-metadata.ts","lib/work/pull-request-scope.ts","lib/work/set-state.ts","schemas/work-management/contracts/work-item-structure.json","tests/work-patch.test.ts","tests/work-pr-scope.test.ts"],"outputs":["backlog/60541-author-schema-aware-work-item-metadata.md","backlog/records/record-wi-60541-race-sync-validation.md"],"digest":"a2c463b30080655848c2f3d41282f745362780f28fba6e2932f121e31d617b58"}
