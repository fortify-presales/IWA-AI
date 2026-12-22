# Feature Specification: Fortify Demo Workflows

**Status**: Implemented | **Branch**: `main` | **Date**: 2026-09-08
**Input**: Add Fortify change-review and remediation demonstrations, and a secure AI-assisted coding walkthrough.

## Overview

This feature adds repeatable Fortify skill demonstrations for local change review and Fortify-backed remediation. Change-review demos are temporary patch fixtures, while remediation demos are committed, scan-visible targets that Fortify Remediation Aviator can fix.

The secure AI-assisted coding walkthrough is a third scenario. It does not introduce an intentional
vulnerability, and its example feature is implemented only during the demo.

Together with Fortify Agentic Analyzer (FAA) analysis, these form four presenter scenarios
indexed by `DEMO.md`: secure AI-assisted coding, assisted remediation with Fortify Aviator, and
agentic analysis with FAA. Each scenario has its own guide under `docs/demos/`; vulnerability
payloads are kept separately in `docs/vulnerabilities.md`.

## Is this an intentional vulnerability demonstration?

- [ ] No — this is a normal feature/fix.
- [x] Yes — see Constitution Principle II (Documented Vulnerability Lifecycle). If yes, fill in:
  - **CWE**: CWE-89, CWE-918 (change review), and CWE-78 (remediation)
  - **Purpose**: Demonstrate `/fortify-change-review` on local diffs, `/fortify-remediate` using Aviator fix guidance from committed Fortify findings, and CI Aviator remediation PR creation on the dedicated demo branch.
  - **Fix**: Use parameterized database access and restrict outbound server-side requests to approved destinations, and run OS commands with `execFile` argument arrays and allowlisted input instead of shell strings.
  - Confirms: change-review vulnerabilities live in patch fixtures; remediation targets use the documented `packages/api/src/remediationDemo/` exception when the remediation patch is applied on a demo branch, and `docs/demos/02-aviator-pull-request.md` documents the branch workflow.

## User Scenarios

### Primary scenario

Given a clean working tree, when a demo operator applies a change-review patch, then `/fortify-change-review` can review the resulting diff and the patch can be reverted before commit.

### Additional scenarios

- Given committed remediation demo targets are pushed on the platform's demo feature branch (`demo/aviator-remediate-fod` or `demo/fortify-remediate-ssc`), when the pipeline scan completes with Aviator remediations, then the pipeline pushes an Aviator remediation branch and opens a pull request into that feature branch.
- Given remediation demo targets have already been scanned, when a developer filters Fortify findings by `packages/api/src/remediationDemo` in the IDE, then `fcli fod aviator apply-remediations`, `fcli aviator ssc apply-remediations`, or `/fortify-remediate` can preview and apply Aviator fixes for selected issue IDs.
- Given normal runtime app usage, when users navigate the app, then remediation demo targets are reachable only through the dedicated `/api/v3/remediation-demo` API prefix and are not linked from public UI.
- Given a compatible coding client and a disposable branch, when the presenter requests the barcode label exercise, the agent shows a live exact-version Debricked decision before changing dependencies and the actual Fortify Change Review on the final diff.

### Edge cases

- Patch application must fail clearly if the target file has local changes or if the patch is already applied.
- Remediation demo targets must remain unmarked with `INSECURE:` so Aviator does not reject them as INTENTIONAL findings.

## Functional Requirements

- **FR-001**: The repository MUST provide committed patch fixtures for two `/fortify-change-review` demos: SQL injection and SSRF.
- **FR-002**: The repository MUST provide PowerShell and npm commands to list, apply, revert, and check patch-demo status.
- **FR-003**: The repository MUST include a committed remediation patch fixture that creates TypeScript targets under `packages/api/src/remediationDemo/` for Fortify SAST/Aviator scans on a demo branch.
- **FR-004**: Remediation targets MUST be scan-visible through the dedicated `/api/v3/remediation-demo` API prefix but not linked from public UI entries.
- **FR-005**: Governance docs MUST describe the narrow exception allowing unmarked remediation targets.
- **FR-006**: `DEMO.md` MUST index the four demo scenarios. Each guide under `docs/demos/` MUST
  document prerequisites, reset, exact operator commands, expected evidence, and cleanup. The
  remediation guide MUST cover both the CI pull-request path and IDE remediation of an existing
  finding, including Fortify issue-selection guidance.
- **FR-008**: Aviator remediation MUST stay disabled outside the corresponding demo branch. The FoD
  workflow MAY run remediation in its scan job, gated to `demo/aviator-remediate-fod`, with
  `contents: write` and `pull-requests: write` permissions on that job; the broader permission scope
  MUST be documented. The SSC workflow MAY use a separate remediation job gated to
  `demo/fortify-remediate-ssc`.
- **FR-007**: The secure coding walkthrough MUST use shared [agent instructions](../../AGENTS.md), require live tool evidence, and support clients that expose local STDIO MCP and the Fortify Change Review skill.

## Synthetic inventory barcode-label exercise

Implement only on the disposable branch. Add `POST /api/v3/admin/inventory/barcode-label` under the
existing admin inventory router. Accept a JSON `itemId` consisting of the literal `DEMO-` prefix
followed by 1–16 ASCII uppercase letters or digits. Reject missing, non-string, malformed, or
overlength input with HTTP 400 before encoding. Do not trim or normalize input or echo rejected
values.

Return HTTP 200 with a Code 128 PNG containing only the validated ID. Use fixed rendering settings
and generate the image in memory. Do not look up or change stock, persist files, call external
services, or add UI. Use one maintained Node.js-compatible encoder after the live policy decision;
no dependency is preapproved by this spec.

Use focused Vitest/Supertest tests for the successful PNG response and signature, minimum and maximum
ID lengths, invalid inputs (including trailing whitespace and a 17-character suffix), and the
existing admin access boundary. Verify the decoded ID once with a trusted offline reader rather than
adding a test decoder dependency. Do not change the existing MFA QR implementation.

## Out of Scope

- Adding new public exploit endpoints for the remediation targets.
- Changing or removing existing permanent `INSECURE:` vulnerability markers.
- Updating intentionally pinned vulnerable dependencies.

## Success Criteria

- **SC-001**: A demo operator can apply and revert each change-review patch from PowerShell or npm.
- **SC-002**: `npm run build -w packages/api` succeeds with the committed remediation targets.
- **SC-003**: Patch validation confirms remediation targets are unmarked and registered only through the dedicated demo API prefix after the remediation patch is applied.
- **SC-004**: A Fortify scan can produce findings whose paths include `packages/api/src/remediationDemo` for `/fortify-remediate` targeting.
- **SC-005**: The presenter can show the live policy decision before any dependency edit and the
  real review and test results for the final feature diff, or clearly show why the demo stopped.

## Affected Packages

- [ ] `packages/shared` — not affected
- [ ] `packages/agent` — not affected
- [x] `packages/api` — remediation demo targets created by patch on a demo branch
- [ ] `packages/web` — not affected