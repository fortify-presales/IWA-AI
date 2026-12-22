# Scenario 3 — Aviator Remediation in the IDE

**Shows:** a developer previews and selectively applies Fortify Remediation Aviator fixes for an
existing, already-scanned finding from the IDE. They use `fcli fod aviator apply-remediations`,
`fcli aviator ssc apply-remediations`, or the `/fortify-remediate` skill, which wraps the same
commands.

**Duration:** 10–15 minutes against an existing scan.

## Prerequisites

- A FoD release or SSC application version with Aviator-processed SAST findings. The simplest source is
  the feature-branch scan from
  [Scenario 2 — Aviator Remediation Pull Request from CI](02-aviator-pull-request.md).
- **FoD:** Aviator is enabled for the tenant. **SSC:** Aviator is configured and has audited the
  application version.
- `fcli` installed and an authenticated FoD or SSC session.
- Optional: the `fortify-remediate` skill in your coding agent.

Aviator remediations are matched to the source code that was scanned. Work in a local branch created
from the scanned commit. If you use the Scenario 2 branch, create it before that scenario's Aviator pull
request is merged.

## Reset

```powershell
git fetch origin
git switch -c local/aviator-ide origin/demo/aviator-remediate-fod
npm run build -w packages/api
```

For SSC, use `origin/demo/fortify-remediate-ssc` instead.

## Presenter steps

1. In FoD or SSC, open the scanned branch's findings, filter to `packages/api/src/remediationDemo`,
   and choose one or two issues with Aviator remediations. Note their instance IDs.
2. Sign in from the IDE terminal and preview the proposed changes without modifying files.

   FoD:

   ```powershell
   fcli fod session login ...
   fcli fod aviator download-remediations-cache "--rel=fortify-presales/IWA-AI:demo/aviator-remediate-fod" -f aviator-remediations.zip -y
   fcli fod aviator apply-remediations --from-cache aviator-remediations.zip --preview
   ```

   SSC:

   ```powershell
   fcli ssc session login ...
   fcli aviator ssc download-remediations-cache "--av=fortify-presales/IWA-AI:demo/fortify-remediate-ssc" --latest -f aviator-remediations.zip -y
   fcli aviator ssc apply-remediations --from-cache aviator-remediations.zip --preview
   ```

3. Apply only the selected issues, then show the diff in the IDE.

   ```powershell
   fcli fod aviator apply-remediations --from-cache aviator-remediations.zip --issue-ids <id1>,<id2>
   # or: fcli aviator ssc apply-remediations --from-cache aviator-remediations.zip --issue-ids <id1>,<id2>
   git --no-pager diff
   ```

   To show the agent-driven version, ask your coding agent to run `/fortify-remediate` for the same
   issue IDs. The skill uses the same Aviator remediations, normalizes any `Src/` path prefix, and
   reports what it changed.

4. Rebuild and run the tests:

   ```powershell
   npm run build -w packages/api
   npm run test:vulns -w packages/api
   ```

5. Commit the fix only if you want a rescan to confirm it. Otherwise, discard it during cleanup.

Downloading the cache once allows repeated previews and selective applies without more platform
downloads. Do not commit `aviator-remediations.zip`.

## Expected evidence

| Checkpoint | What the audience should see |
| --- | --- |
| Preview | `--preview` output listing available remediations, without file changes |
| Selective apply | Only the chosen issues changed in the IDE diff |
| Validation | Build and test output after the fixes |

## FoD path prefixes

When the GitHub Actions pipeline packages with ScanCentral, findings reference files under
`Src/packages/...`. The `/fortify-remediate` instructions in this repository already strip one leading
`Src/` segment. To make those paths resolve locally for other tools, create an ignored junction or
symlink.

Windows:

```powershell
mkdir Src
cmd /c mklink /J Src\packages packages
Add-Content .git/info/exclude "Src"
```

Linux/macOS:

```bash
mkdir Src
ln -s ../packages Src/packages
echo "Src" >> .git/info/exclude
```

## Talking points

- The developer chooses which Aviator fixes to apply, and sees them as a normal local diff.
- Preview first, then apply selectively; nothing changes until the developer decides.
- A rescan confirms the fix after it is committed.

## Cleanup

```powershell
git switch main
git branch -D local/aviator-ide
Remove-Item aviator-remediations.zip -ErrorAction SilentlyContinue
```
