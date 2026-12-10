---
"@calan-co/doc-vader": minor
---

Add `dv work patch <work-id> --claim <token> --operations <path>` for atomic, schema-validated patches to allowlisted Work Item metadata. The command preserves Markdown body bytes, stores token-free metadata provenance, rechecks its active same-item claim before rename, and rejects state, identity, receipt, completion-date, and terminal mutations.
