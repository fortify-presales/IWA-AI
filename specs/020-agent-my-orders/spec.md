# Feature Specification: Agent My Orders Lookup

**Status**: Implemented | **Branch**: `020-agent-my-orders` | **Date**: 2026-12-22
**Input**: Let the signed-in customer ask the assistant for the status of their orders.

## Overview

Add an agent tool that lists orders belonging to the currently authenticated customer, so questions
such as "what is the status of my orders" can be answered without asking for an order number. The
customer identity is supplied by the API session, not by model-generated tool arguments.

## Is this an intentional vulnerability demonstration?

- [x] No — this is a normal feature.

## User Scenarios

### Primary scenario

Given a signed-in customer with orders and a configured model, when they ask for their order
statuses, then the assistant can list their orders and report whether each has shipped.

### Additional scenarios

- Given a signed-in customer with no orders, when the assistant lists orders, then it reports that
  no orders were found.
- Given an anonymous visitor, when the model requests the order-list tool, then the API denies the
  tool and asks the visitor to sign in.

### Edge cases

- The model cannot select or override the user ID used to scope the order list.
- Existing lookup-by-order-ID behavior remains unchanged.

## Functional Requirements

- **FR-001**: The agent MUST provide a no-argument `list_my_orders` tool.
- **FR-002**: The API MUST bind the tool to the authenticated user's ID and return only that user's
  order number, shipped status, order date, amount, and order-page link.
- **FR-003**: The tool MUST require authentication and MUST report an empty result clearly.
- **FR-004**: The authenticated system prompt MUST describe order listing; the anonymous prompt
  MUST direct visitors to sign in before order access.
- **FR-005**: Existing agent tools and intentional vulnerability demonstrations MUST remain
  unchanged.

## Out of Scope

- Changing or hardening lookup by arbitrary order ID.
- Order modification, cancellation, or shipping-address changes.
- Order list pagination.

## Success Criteria

- **SC-001**: A signed-in customer can ask for their orders without providing an order ID.
- **SC-002**: The list callback receives no model-controlled identity and reads orders only for the
  session user.
- **SC-003**: Anonymous calls are denied, and a signed-in customer with no orders receives a clear
  empty-state response.
- **SC-004**: The workspace builds and focused agent-tool tests pass.

## Affected Packages

- [ ] `packages/shared`
- [x] `packages/agent` — tool contract, prompt, and authentication gate.
- [x] `packages/api` — bind order listing to the session user.
- [ ] `packages/web`
