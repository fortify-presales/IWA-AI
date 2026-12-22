# Tasks: Agent My Orders Lookup

**Input**: Design documents from `specs/020-agent-my-orders/` (`spec.md`, `plan.md`)

## Phase 1: Core Implementation

- [x] T001 Add and export the no-argument `list_my_orders` tool in `packages/agent/src/tools/myOrdersTool.ts` and `packages/agent/src/index.ts`.
- [x] T002 Register the tool and authentication gate in `packages/agent/src/AgentService.ts` and `packages/agent/src/tools/toolAccess.ts`.
- [x] T003 Update authenticated and anonymous capabilities in `packages/agent/src/systemPrompt.ts`.
- [x] T004 Bind order summaries to the authenticated session user in `packages/api/src/api/v3/agent.ts`.

## Phase 2: Tests and Validation

- [x] T005 Add focused tool/authentication and session-scoping tests in `packages/api/tests/vulnerabilities/agentToolAccessTiers.test.ts` and `packages/api/tests/unit/agentMyOrders.test.ts`.
- [x] T006 Build the workspace and run the focused agent access tests.
