---
$schema: schemas/work-management/frontmatter/record.json
id: record:wi-60540-integrated-validation
title: WI-60540 integrated validation
summary: WI-60540 integrated validation
type: record
subtype: test-result
lifecycle: active
status: ready
status_reason: recorded
---

## Recorded At

2026-12-10T10:49:36.292Z

## Outcome

passed

## Observation

Full integrated validation passed on d687c8b9bd4cabeb64724043a23b046d50ba5840; documentation and backlog validation passed after PR linkage on cbb5e5b53582f6f1dd2ac03f75538663f1d9eef2.

## Subject References

- wi-60540
- claim-sha256:e66a4910bc3eb77ab042cd5e83e4b8bb32e3eca7ab0dfd439819b94e73e7bda2

## Artifact References

- d687c8b9bd4cabeb64724043a23b046d50ba5840
- cbb5e5b53582f6f1dd2ac03f75538663f1d9eef2

## Supporting References

- `pnpm test`: 836 passed, 2 skipped
- `pnpm run docs:lint`
- `pnpm run backlog:validate`
- `pnpm run backlog:validate:ci:raw`

## Notes

- Verified PR scope: {"pr":"https://github.com/calan-co/doc-vader/pull/169","prId":5751594007,"repoId":1095948626,"source":"pilot-readiness/wi60540-post-c4","head":"cbb5e5b53582f6f1dd2ac03f75538663f1d9eef2","target":"staging","base":"8f8579bccc89b0dcef2f785f50f7a2f7a8074433","inputs":[".changeset/path-scoped-backlog-audit-policy.md","README.md","backlog/60540-configure-path-scoped-backlog-audit-policy.md","lib/backlog/audit.ts","tests/backlog-audit.test.ts"],"outputs":["backlog/60540-configure-path-scoped-backlog-audit-policy.md","backlog/records/record-wi-60540-integrated-validation.md"],"digest":"f4fbfad0f2e9168a559baa50532183561410fc19ddc4656052b3d94edf09e17f"}
