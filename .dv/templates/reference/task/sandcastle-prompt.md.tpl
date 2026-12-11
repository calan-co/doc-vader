# Work Item: {{ id }}

Implement `{{ title }}` from `{{ filePath }}` using the canonical `dv work` commands for selection, claims, locks, evidence, and terminal handling.

## Current State

- Status: `{{ status }}`
- Lifecycle: `{{ lifecycle }}`
{% if tags %}
- Tags: `{{ tags }}`
{% endif %}

{% if dependencies %}
## Dependencies

{% for dependency in dependencies %}
- `{{ dependency.type }}`: {{ dependency.target }}
{% endfor %}
{% endif %}

{% if relationships %}
## Relationships

{% for relationship in relationships %}
- `{{ relationship.type }}`: {{ relationship.target }}
{% endfor %}
{% endif %}

## Acceptance Criteria

{% for criterion in acceptanceCriteria %}
- {{ criterion.text }}
{% endfor %}

## Execution Flow

1. Claim this work item before execution with `dv work claim <task-id> --holder <holder> --json`, then use the returned claim token for lifecycle and evidence commands.
2. Let lifecycle commands enforce their validation and evidence gates; do not treat Git hooks or prompt instructions as deterministic enforcement.
3. Route unrecoverable claim conflicts to `dv claim release <claim-token> --outcome conflict`.
4. If the work item is blocked after a non-success release, recover it with `dv work recover <task-id>`.
5. Keep successful claim release behind the existing validation and evidence gates.

## Source Context

{% for section in body.sections %}
### {{ section.title }}

{{ section.content }}
{% endfor %}

## Execution Boundary

Use the canonical work item JSON as the source of truth. Do not implement claims, ready selection, work records, scope graphs, artifact reservations, hosted authority, revocation, or automatic close/finalize in this slice.

## Temporary Checklist and Completion Protocol

Until Doc-Vader has runtime-backed claim completion, maintain checklist state explicitly:

1. Check `- [ ]` items only when concrete branch evidence satisfies the item.
2. Leave unsupported, partial, or blocked items unchecked.
3. Record evidence with `dv work record --claim` after validation passes.
4. Do not mark the Work Item complete or closed from an implementation prompt.
5. Output `<promise>COMPLETE</promise>` only when all required task, deliverable, and acceptance checkboxes for this slice are checked with evidence and validation has passed.
