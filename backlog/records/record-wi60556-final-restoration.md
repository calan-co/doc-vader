---
$schema: schemas/work-management/frontmatter/record.json
id: record:wi60556-final-restoration
title: WI-60556 terminal restoration validation
summary: WI-60556 terminal restoration validation
type: record
subtype: test-result
lifecycle: active
status: ready
status_reason: recorded
links:
  supporting_reference:
    - https://github.com/calan-co/doc-vader/pull/171
---

## Recorded At

2026-12-11T22:49:34Z

## Outcome

passed

## Observation

The premature terminal completion was rolled back through the canonical work-state command and the final validation evidence was restored byte-for-byte from the named include-untracked stash before re-completion.

## Subject References

- wi-60556
- claim-sha256:d047fb62f0db5be0a62920520407998386f79e6150356ab0b5cfc5858c9475d3

## Findings

- Canonical rollback receipt uses rollback-completed-to-running-for-pr-workflow under claim-sha256:19ab31f8c0a6173dba0eda6ec4ab24b6522aca8f6bc30150ff23f9ab186ce215.
- Restored backlog/audit/auditing-backlog-report.json SHA-256: 5dad358040df30c48ebdbb77ba74da6805a44936e6f36e50d43b1ba49d89947b.
- Restored .tmp-wi60556.json SHA-256: 860ecdce78a2366232c16267ca46a29ab82666aef6f8f02d81c82e6442b321ea.

## Artifact References

- .husky/pre-push
- scripts/validate-work-items-pre-push.ts

## Supporting References

- https://github.com/calan-co/doc-vader/pull/171

## Notes

- Restoration used named stash wi60556-terminal-repair-preserve-20261211 with --include-untracked; post-apply SHA-256 values matched the pre-stash bytes.
- The restoration hashes are retained in this Record rather than written into the audit report or .tmp-wi60556.json.
- Verified PR scope: {"pr":"https://github.com/calan-co/doc-vader/pull/171","prId":5769743765,"repoId":1095948626,"source":"pilot-readiness/wi-prepush-ci-parity","head":"7eba1af9b2231326b5c02c67733aea7051ebb51f","target":"staging","base":"32745ba4c483aae56f7af413f284d425650898d3","inputs":["backlog/60556-restore-ci-test-parity-to-pre-push.md","backlog/records/record-wi60556-final-ca34dabe.md"],"outputs":["backlog/60556-restore-ci-test-parity-to-pre-push.md","backlog/records/record-wi60556-final-restoration.md"],"digest":"32db4350cbc8dce62bce9ac8117772f5e7bf714b9dce171637b555982ee78222"}
