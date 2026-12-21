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
  only for `demo/fortify-remediate-fod`. This keeps the pipeline in one job, but the job token has
  write permissions on every eligible run, including runs where remediation is disabled.

| Platform | Feature branch (triggers remediation) | Release / application version                          |
| -------- | ------------------------------------- | ------------------------------------------------------ |
| FoD      | `demo/fortify-remediate-fod`        | `fortify-presales/IWA-AI:demo/fortify-remediate-fod` |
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
(see [Cleanup](#cleanup)). Replace `fod` with `ssc` for the SSC pipeline.

```powershell
git switch main
git pull
git switch -c demo/fortify-remediate-fod
npm run demo:remediate:apply -- --demo route-visible-sqli-cmdi
npm run build -w packages/api
npm run test:vulns -w packages/api
git add packages/api/src/app.ts packages/api/src/remediationDemo
git commit -m "Add Fortify remediation demo targets"
```

## Presenter steps

1. Show the feature-branch diff. It adds a username lookup built with string concatenation and a
   host parameter interpolated into a shell command.
2. Push the branch with `git push -u origin demo/fortify-remediate-fod`. The FoD workflow starts
   automatically, and a manual run on the branch also works.
3. In the FoD workflow run, show the scan, Aviator audit, and `AVIATOR_REMEDIATIONS` step in
   `Fortify-AST-Scan`. Remediation runs before policy checking, so a failed policy gate does not
   prevent it. The step applies available remediations, pushes only the files Aviator changed to a
   new branch, and opens a pull request into `demo/fortify-remediate-fod` using fcli's built-in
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
| Remediation pull request | A pull request from the Aviator remediation branch into `demo/fortify-remediate-<platform>`, with only remediated files changed |
| Rescan                   | The merged fixes start a feature-branch scan that removes the fixed issues                                                        |

## Talking points

- Aviator proposes fixes for issues Fortify actually found, with traceability back to each finding.
- Fixes arrive as a normal, reviewable pull request; they are never merged automatically.
- FoD remediations run in the scan job only on the FoD demo branch; that job has repository write
  permissions on every eligible run, even when remediations are disabled. The SSC workflow keeps its
  separate remediation job.

## Cleanup

```powershell
git switch main
git branch -D demo/fortify-remediate-fod
git push origin --delete demo/fortify-remediate-fod
```

Close the Aviator pull request if it was not merged. Delete its remediation branch from the pull
request page or with `git push origin --delete <branch>`. Repeat for the `ssc` branch if used.
