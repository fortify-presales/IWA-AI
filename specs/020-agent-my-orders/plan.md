# Implementation Plan: Agent My Orders Lookup

**Branch**: `020-agent-my-orders` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

Add a no-argument order-list tool to `AgentService`. The API injects a callback that calls
`OrderRepository.findByUser` with the signed-in session user's ID and returns a small order summary.
Include the tool in authentication gating and update the authenticated/anonymous system prompt
capabilities.

## Technical Context

- **Affected packages**: `@iwa/agent`, `@iwa/api`
- **Dependencies added/changed**: none
- **Data model changes**: none
- **Unknowns**: none

## Constitution Check

- [x] Existing intentional vulnerabilities, markers, catalog entries, and pinned dependencies are
      not changed.
- [x] This feature does not introduce an intentional vulnerability.
- [x] Workspace boundaries remain unchanged; no tsconfig path options are added.
- [x] No optional credentials or startup behavior are introduced.
- [x] Existing order-by-ID IDOR demonstration remains intact.

## Project Structure

```text
specs/020-agent-my-orders/
├── spec.md
├── plan.md
└── tasks.md
```

## Implementation Order

1. Add and export the order-list tool contract.
2. Register the tool, require authentication, and describe its availability in the prompt.
3. Bind its API callback to the authenticated user's ID and return only order status details.
4. Add focused tests for authenticated/anonymous tool access and user-scoped API lookup.
5. Build and run the focused tests.

## Complexity Tracking

None.
