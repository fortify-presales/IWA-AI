# Scenario 4 — Agentic Analysis with Fortify Agentic Analyzer (FAA)

**Shows:** FAA reasoning about application behaviour, including AI-agent, authorization, and
business-logic weaknesses that rule-based SAST rarely reports, and FAA being selected for
higher-risk pull requests by a risk-based policy.

**Duration:** 15–20 minutes to present existing results; scan time varies. Run scans before the
session where possible.

## Prerequisites

- `fcli` installed and an authenticated FoD and/or SSC session.
- The FAA runtime available to the checked-in FoD/SSC custom actions.
- For the pull-request variant, the repository's FoD (or SSC) workflow secrets and variables configured.

The [FAA application context](../faa-additional-context.md) describes this repository's architecture
and intended trust boundaries. Use it when explaining why a finding matters for this application.

## Option A — scoped scan from a workstation

Scan `packages/` and import the SARIF into the target release or application version:

```powershell
pwsh -File .\bin\faa-scan.ps1 -Target fod
# or: -Target ssc, or -Target both (default)
# override targets with -FodRelease / -SscAppVersion
```

The SARIF is written locally (`iwa-ai.faa-fod.sarif` / `iwa-ai.faa-ssc.sarif`) and imported into the
platform, which processes it asynchronously.

## Option B — risk-selected pull-request scan

Use a same-repository, non-draft pull request that changes a non-Markdown file under `packages/` and
has completed declarations. Adding the `faa-required` label is a deterministic way to select it. The
workflow scores the PR against [faa-policy.json](../../.github/faa-policy.json) and runs a
differential FAA scan only when the score meets the threshold. See the
[FAA execution runbook](../faa-execution.md) for the flow, scoring, artifacts, and the
[demo trust boundary](../faa-execution.md#demo-trust-boundary). To reuse the remediation demo targets,
see the optional pull request step in
[Scenario 2](02-aviator-pull-request.md#optional-fortify-pull-request-comment-and-faa).

## Presenter steps

1. Open the results from a recent FAA run in FoD/SSC. Point out finding areas such as agent prompt
   injection, tool authorization, MFA logic, and mass assignment.
2. Reproduce one or two FAA findings live from the
   [vulnerability catalog](../vulnerabilities.md). For example, use
   [20. Agentic Excessive Agency](../vulnerabilities.md#20-agentic-excessive-agency-missing-approval-cwe-862)
   or [45. Headless Inventory Reordering Agent](../vulnerabilities.md#45-headless-inventory-reordering-agent-cwe-1427-cwe-862-cwe-841).
3. Explain that FAA's agentic and business-logic analysis complements, rather than replaces,
   rule-based SAST.
4. For Option B, show the `FAA-Risk-Summary` result (score, `do_faa`, change range) and the
   `faa-scan-<PR>` artifact or imported issues for a selected PR. Show a below-threshold PR whose
   scan job was skipped.

## Expected evidence

| Checkpoint | What the audience should see |
| --- | --- |
| Results | FAA issues in FoD/SSC, or the SARIF and `.sarif.md` report |
| Reproduction | A live exploit of an FAA-reported weakness from the catalog |
| Selection (Option B) | Risk score and selection decision, and the scan running only when selected |

No skipped, cancelled, or test-only job proves FAA execution.

## Talking points

- FAA targets weaknesses that depend on intent and context, especially in AI-agent code.
- Risk-based selection spends agentic analysis where changes matter most.
- Importing or reporting a finding does not resolve, suppress, or risk-accept it.

## Cleanup

Close or delete any demo pull requests and branches. FAA artifacts are retained for 14 days and may
contain code snippets.
