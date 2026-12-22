# Tasks: Fortify Demo Workflows

**Input**: Design documents from `specs/099-fortify-demo-workflows/` (`spec.md`, `plan.md`)
**Tests**: Validate patch application in both the baseline and patch-applied demo branch states.

## Format

`- [ ] [TaskID] [P?] Description with exact file path`

## Phase 1: Governance

- [x] T001 Update `specs/memory/constitution.md` with the `packages/api/src/remediationDemo/` marker exception
- [x] T002 Update `.github/copilot-instructions.md` with the same remediation-demo exception

## Phase 2: Remediation Demo Branch Patch

- [x] T003 Add route-visible SQL injection and command injection remediation branch patch in `demo-patches/fortify-remediate/route-visible-sqli-cmdi.patch`
- [x] T004 Add remediation patch commands in `bin/fortify-demo-vulns.mjs` and `package.json`

## Phase 3: Change Review Patch Tooling

- [x] T005 Add SQL injection patch fixture in `demo-patches/fortify-change-review/cwe-89-username-lookup.patch`
- [x] T006 Add SSRF patch fixture in `demo-patches/fortify-change-review/cwe-918-newsletter-template.patch`
- [x] T007 Add shared patch tool in `bin/fortify-demo-vulns.mjs`
- [x] T008 Add PowerShell wrapper in `bin/fortify-demo-vulns.ps1`
- [x] T009 Add Bash wrapper (removed in T018; PowerShell is the supported shell entry point)
- [x] T010 Add npm convenience scripts in `package.json`

## Phase 4: Workflow and Documentation

- [x] T011 Enable Aviator remediations in `.github/workflows/fod.yml` and `.github/workflows/scancentral.yml` only for pushes and manual runs on `demo/aviator-remediate-fod` and `demo/fortify-remediate-ssc`
- [x] T012 Document exact demo workflows in the `docs/demos/` scenario guides
- [x] T013 Add this spec set under `specs/099-fortify-demo-workflows/`

## Phase 5: Validation

- [x] T014 Run patch tool status/list checks
- [x] T015 Apply and revert each patch fixture
- [x] T016 Run `npm run build -w packages/api`
- [x] T017 Run `npm run test:vulns -w packages/api`

## Phase 6: PowerShell-Only Script Maintenance

- [x] T018 Remove duplicate Bash variants and obsolete container/FoD wrappers; update the retained PowerShell entry points and their callers

## Phase 7: Secure AI-Assisted Coding Walkthrough

- [x] T019 Define the synthetic label exercise in `spec.md` and the shared policy in root `AGENTS.md`.
- [x] T020 Document the cross-IDE tool setup in `README.md` and the evidence to show in `docs/demos/01-secure-ai-assisted-coding.md`.
- [ ] T021 Rehearse on a disposable branch in VS Code and at least one other compatible client; verify live tool evidence and focused test results before claiming support for that client.

## Phase 8: Scenario-Based Demo Documentation

- [x] T022 Split `DEMO.md` into a scenario index, `docs/demos/` scenario guides, and the `docs/vulnerabilities.md` payload catalog; remove dated scan snapshots.
- [x] T023 Retarget governance, templates, specs, and scan-package excludes from `DEMO.md` to the new locations.

## Phase 9: Aviator Remediation Scenarios

- [x] T024 Split Aviator remediation into distinct scenarios: `docs/demos/02-aviator-pull-request.md` (CI pull request into the feature branch) and `docs/demos/03-aviator-ide-remediation.md` (IDE `apply-remediations` preview and selective apply); renumber FAA to `docs/demos/04-agentic-analysis-faa.md`.
- [x] T025 Enable FoD Aviator remediation in the scan job only on `demo/aviator-remediate-fod`, with the required repository write permissions; document that the job token has write access on all eligible runs.
- [ ] T026 Rehearse Scenario 2 on FoD and SSC; confirm the remediation branch, pull request, and rescan after merge.
- [x] T027 Replace the SSRF remediation target with a command injection target (CWE-78) and rename the patch to `route-visible-sqli-cmdi.patch`; FoD SAST scan 2670829 indexed `SsrfTarget.ts` but produced no SSRF finding, so it never reached Aviator.

## Dependencies

- Phase 1 blocks Phase 2
- Phase 2 and Phase 3 can run independently after Phase 1
- Phase 4 runs after implementation details are known
- Phase 5 runs last