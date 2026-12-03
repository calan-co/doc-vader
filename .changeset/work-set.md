---
"@calan-co/doc-vader": minor
---

Add `dv work set <work-id> --status <status> --reason <reason>` to commit a profile-approved transition and its receipt in the canonical Work Item. Admission does not acquire an execution lease; execution and terminal transitions require `--claim`. If verification fails after rename, inspect the item before retrying.
