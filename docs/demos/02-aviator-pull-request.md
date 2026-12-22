# Scenario 2 — Aviator Remediation Pull Request from CI

**Shows:** a feature branch introduces example vulnerabilities. The pipeline scans it, and Fortify
Remediation Aviator pushes its fixes to a new branch with a pull request back into the feature branch.

**Duration:** 10 minutes plus pipeline and scan time. Run it before the session if time is limited.

This scenario also creates the scanned findings used by
[Scenario 3 — Aviator Remediation in the IDE](03-aviator-ide-remediation.md).

## Prerequisites

- **FoD:** Aviator is enabled for the tenant, and the repository's FoD GitHub Actions secrets and
  variables are configured. See [fod.yml](../../.github/workflows/fod.yml).
- **SSC:** ScanCentral and Aviator are configured. `AVIATOR_URL` and `AVIATOR_TOKEN` must be set, because
  SSC remediations come from the Aviator audit. See [scancentral.yml](../../.github/workflows/scancentral.yml).
- **GitHub:** permission to push branches, plus the repository setting **Settings → Actions →
  General → Allow GitHub Actions to create and approve pull requests**. The FoD scan job uses
  `GITHUB_TOKEN` with `contents: write` and `pull-requests: write`; Aviator remediations are enabled
  only for `demo/aviator-remediate-fod`. This keeps the pipeline in one job, but the job token has
  write permissions on every eligible run, including runs where remediation is disabled.

| Platform | Feature branch (triggers remediation) | Release / application version                          |
| -------- | ------------------------------------- | ------------------------------------------------------ |
| FoD      | `demo/aviator-remediate-fod`        | `fortify-presales/IWA-AI:demo/aviator-remediate-fod` |
| SSC      | `demo/fortify-remediate-ssc`        | `fortify-presales/IWA-AI:demo/fortify-remediate-ssc` |

Aviator remediation pull requests are created only by pushes or manual runs of these branches. Other
branches receive Aviator audits, but do not run the remediation action.

## Demo targets

The example vulnerabilities are a committed patch fixture. Applying it creates route-visible files under
`packages/api/src/remediationDemo/`. These files are intentionally not marked with `INSECURE:`
comments, because Fortify Aviator refuses findings marked as intentional. They are registered only under
`/api/v3/remediation-demo` and are not shown in the public vulnerability table.

```text
GET  /api/v3/remediation-demo/sql-injection?username=admin
GET  /api/v3/remediation-demo/command-injection?host=127.0.0.1
```

## Reset

Start from an up-to-date `main`, and delete any previous demo branch and remediation branches first
(see [Cleanup](#cleanup)). For the SSC pipeline, use `demo/fortify-remediate-ssc` instead.

```powershell
git switch main
git pull
git switch -c demo/aviator-remediate-fod
npm run demo:remediate:apply -- --demo route-visible-sqli-cmdi
npm run build -w packages/api
npm run test:vulns -w packages/api
git add packages/api/src/app.ts packages/api/src/remediationDemo
git commit -m "Add Fortify remediation demo targets"
```

## Presenter steps

1. Show the feature-branch diff. It adds a username lookup built with string concatenation and a
   host parameter interpolated into a shell command.
2. Push the branch with `git push -u origin demo/aviator-remediate-fod`. The FoD workflow starts
   automatically, and a manual run on the branch also works.
3. In the FoD workflow run, show the scan, Aviator audit, and `AVIATOR_REMEDIATIONS` step in
   `Fortify-AST-Scan`. Remediation runs before policy checking, so a failed policy gate does not
   prevent it. The step applies available remediations, pushes only the files Aviator changed to a
   new branch, and opens a pull request into `demo/aviator-remediate-fod` using fcli's built-in
   `github-remediations-pr` action. For SSC, show its remediation job applying the latest
   Aviator-processed artifact uploaded during this run with `fcli aviator ssc apply-remediations`,
   then opening the pull request with `gh`. If Aviator has no remediations, no branch or pull request
   is created.
4. Open the pull request. Walk through each fix next to the matching finding in FoD or SSC, filtered to
   `packages/api/src/remediationDemo`.
5. Review the pull request like any other change, then merge it. The merge is a push to the feature
   branch, so it starts a new scan that should show the fixed issues as removed.

Pull requests created with `GITHUB_TOKEN` do not trigger other workflows, and this one targets the
feature branch rather than `main`. That makes the rescan after the merge the security check for the fix.

If you also plan to run [Scenario 3](03-aviator-ide-remediation.md) against these findings, create its
local branch before merging the Aviator pull request.

## Expected evidence

| Checkpoint               | What the audience should see                                                                                                      |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Scan                     | SAST issues for `packages/api/src/remediationDemo` in FoD/SSC and the job summary                                               |
| Remediation pull request | A pull request from the Aviator remediation branch into the platform's feature branch, with only remediated files changed      |
| Rescan                   | The merged fixes start a feature-branch scan that removes the fixed issues                                                        |

## Talking points

- Aviator proposes fixes for issues Fortify actually found, with traceability back to each finding.
- Fixes arrive as a normal, reviewable pull request; they are never merged automatically.
- FoD remediations run in the scan job only on the FoD demo branch; that job has repository write
  permissions on every eligible run, even when remediations are disabled. The SSC workflow keeps its
  separate remediation job.

## Optional: Fortify pull request comment and FAA

The remediation pull request targets the feature branch, so it does not trigger the `pull_request`
scan or a Fortify PR comment. Those only run for pull requests into `main`. To show them, open a
separate **draft** pull request into `main` with the unfixed demo targets. **Never merge it.**

Each step waits for a full scan, so prepare it before the session or start it while presenting
another scenario.

```powershell
git switch main
git pull
git switch -c demo/fortify-pr-comment
npm run demo:remediate:apply -- --demo route-visible-sqli-cmdi
git add packages/api/src/app.ts packages/api/src/remediationDemo
git commit -m "Add Fortify PR comment demo targets"
git push -u origin demo/fortify-pr-comment
gh pr create --draft --base main --title "DEMO ONLY - do not merge: Fortify PR comment" --body-file <description.md>
```

Fill in the description from the [pull request template](../../.github/PULL_REQUEST_TEMPLATE.md).

1. **PR comment.** Draft pull requests always run the SAST job, even when `FAA_DEMO_ONLY` is
   `true`. When the scan finishes, show the Fortify comment on the pull request and relate it to the
   SQL injection and command injection targets. Pull request runs do not create Aviator remediations.
   For SSC, [scancentral.yml](../../.github/workflows/scancentral.yml) also enables PR comments.
2. **FAA follow-on.** FAA runs only for non-draft pull requests that meet the
   [risk threshold](../../.github/faa-policy.json). The demo patch alone scores below it. Mark the
   pull request **Ready for review** and add the `faa-required` label, then either:
   - run **Actions → Fortify Agentic Analysis → Run workflow** from `main` with the PR number and
     the license platform (`fod` or `ssc`). This reuses the branch release from step 1 and does not
     rerun SAST. Or
   - push another commit to the branch. Marking the pull request ready or adding the label does not
     start a run on its own.

   See [Scenario 4](04-agentic-analysis-faa.md#option-b--risk-selected-pull-request-scan) and the
   [FAA execution runbook](../faa-execution.md) for scoring and results.

## Cleanup

```powershell
git switch main
git branch -D demo/aviator-remediate-fod
git push origin --delete demo/aviator-remediate-fod
```

Close the Aviator pull request if it was not merged. Delete its remediation branch from the pull
request page or with `git push origin --delete <branch>`. Repeat for `demo/fortify-remediate-ssc` if used.

If you ran the optional pull request comment demo, close its pull request without merging:

```powershell
gh pr close demo/fortify-pr-comment --delete-branch
git branch -D demo/fortify-pr-comment
```

Closing a pull request normally deletes its FoD release, but
[fod-cleanup.yml](../../.github/workflows/fod-cleanup.yml) skips `demo/*` branches. FoD
reserves deleted release names, so keep these releases; the next demo run scans into the same release.
