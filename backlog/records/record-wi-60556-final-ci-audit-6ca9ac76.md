---
$schema: schemas/work-management/frontmatter/record.json
id: record:wi-60556-final-ci-audit-6ca9ac76
title: WI-60556 fresh CI audit at 6ca9ac76
summary: WI-60556 fresh CI audit at 6ca9ac76
type: record
subtype: test-result
lifecycle: active
status: ready
status_reason: recorded
---

## Recorded At

2026-12-11T23:59:06.321Z

## Outcome

passed

## Observation

pnpm run backlog:validate:ci generated a fresh audit for WI-60556 from published PR #171 head 6ca9ac7668c3045cc1b7e6e5f4639e312567da30.

## Subject References

- wi-60556
- claim-sha256:9c3e953ebbde80cd9bf11e0c56e74b1894060fd0656a0f3ec6e1c4c3fcc1f4d4

## Findings

- pnpm run backlog:validate:ci passed.
- The generated report has 0 parse errors and 0 schema violations.

## Artifact References

- backlog/audit/auditing-backlog-report.json (SHA-256 ecff9d4de16adb57d0434130cc1efab958f530b5dec566299276225d84cc1382)

## Notes

- The report was generated before this Record at exact published PR #171 head 6ca9ac7668c3045cc1b7e6e5f4639e312567da30.
- The uncommitted artifact is SHA-256 verified in stash@{0}: wi60556-final-ci-audit-6ca9ac76-sha256-verified.
- This Record does not assert the stale WI-60551 audit SHA.
- Verified PR scope: {"pr":"https://github.com/calan-co/doc-vader/pull/171","prId":5769743765,"repoId":1095948626,"source":"pilot-readiness/wi-prepush-ci-parity","head":"6ca9ac7668c3045cc1b7e6e5f4639e312567da30","target":"staging","base":"32745ba4c483aae56f7af413f284d425650898d3","inputs":["backlog/60556-restore-ci-test-parity-to-pre-push.md","backlog/records/record-wi-60556-closure-evidence-remediation.md","backlog/records/record-wi-60556-preterminal-8cd2b21f.md","backlog/records/record-wi60556-final-ca34dabe.md","backlog/records/record-wi60556-final-restoration.md"],"outputs":["backlog/60556-restore-ci-test-parity-to-pre-push.md","backlog/records/record-wi-60556-final-ci-audit-6ca9ac76.md"],"digest":"4aeb0e1f10fc99f6811b6c11f4f393386da92efa28eb968427f218161b0f6a50"}
