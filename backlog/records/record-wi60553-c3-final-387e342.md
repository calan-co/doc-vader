---
$schema: schemas/work-management/frontmatter/record.json
id: record:wi60553-c3-final-387e342
title: WI-60553 C3 exact-head validation
summary: WI-60553 C3 exact-head validation
type: record
subtype: test-result
lifecycle: active
status: ready
status_reason: recorded
links:
  supporting_reference:
    - https://github.com/calan-co/doc-vader/pull/166
    - https://github.com/calan-co/doc-vader/commit/387e3423b8e5f5eca96c423016c2b3337bd4ee25
---

## Recorded At

2026-12-09T16:07:25.745Z

## Outcome

passed

## Observation

C3 migrates an explicitly opened runtime SQLite store in one transaction: it retires pre-C3 path and scope lock rows, persists exact counts, preserves claims and execution history, and rejects pre-C3 named-column writes while C3 writers advance a private generation.

## Subject References

- wi-60553
- claim-sha256:8e08331b268b843b25b281f98c99a6113583d394b63ed8bc2b3c14ec21e2af19
- wi:60553

## Findings

- Exact-head CI passed lint, typecheck, changeset, docs, work-item, and Node 22/24 Ubuntu/macOS tests.
- Focused runtime migration/fence tests pass, including forced rollback, idempotence, preservation, legacy raw insert/update refusal, and legitimate fixture writer generation.
- No broad store scan, direct cleanup, history rewrite, or C4 surface removal is included.

## Artifact References

- lib/runtime/sqlite-store.ts
- tests/runtime-sqlite-store.test.ts
- tests/helpers/work-graph-uac-fixture.ts

## Supporting References

- https://github.com/calan-co/doc-vader/pull/166
- https://github.com/calan-co/doc-vader/commit/387e3423b8e5f5eca96c423016c2b3337bd4ee25

## Notes

- Final independent review and protected merge remain required; C4 stays frozen until merge.
- Verified PR scope: {"pr":"https://github.com/calan-co/doc-vader/pull/166","prId":5727633412,"repoId":1095948626,"source":"pilot-readiness/wi60553-c3-execution","head":"387e3423b8e5f5eca96c423016c2b3337bd4ee25","target":"staging","base":"d4723587390f76e279de5e9c28c5e7352cffdf70","inputs":[".changeset/retire-legacy-runtime-lock-rows.md","backlog/60553-migrate-legacy-path-scope-locks-and-fence-old-binaries.md","lib/runtime/sqlite-store.ts","tests/helpers/work-graph-uac-fixture.ts","tests/runtime-sqlite-store.test.ts"],"outputs":["backlog/60553-migrate-legacy-path-scope-locks-and-fence-old-binaries.md","backlog/records/record-wi60553-c3-final-387e342.md"],"digest":"bd3c2737886ac9064158375f73bb9d5b023e1485c712aac7868edba4b987a5cb"}
