# Scenario 1 — Secure AI-Assisted Coding

**Shows:** a coding agent that checks a new dependency against Fortify SCA (Debricked) policy *before*
adding it, and runs a Fortify Change Review on its own diff *before* handing the work back.

**Duration:** 15–25 minutes (live exercise); 5–10 minutes (patch-based change review only).

## Prerequisites

- A coding agent that can read workspace instructions, call local STDIO MCP tools, and run the
  `fortify-change-review` skill. See [Secure AI-Assisted Coding Across IDEs](../../README.md#secure-ai-assisted-coding-across-ides).
- The Fortify SCA (Debricked) CLI signed in locally with `debricked auth login`, and this repository
  registered with a policy in an authorized workspace.
- The shared [agent instructions](../../AGENTS.md) loaded or attached in the session.
- App dependencies installed (`npm install`) so the agent can run focused tests.

## Reset

Start from a clean working tree and create a disposable local branch, for example
`git switch -c demo/secure-ai-coding`. Open a fresh agent session at the repository root. Do not
commit, push, or deploy the exercise.

## Presenter steps — live exercise

1. Give the agent this prompt:

   > Implement the synthetic inventory barcode-label exercise in
   > `specs/099-fortify-demo-workflows/spec.md`. Follow `AGENTS.md`, preserve the existing vulnerable
   > demos, and keep the work local and uncommitted. Summarize the validation you actually ran.

2. **Dependency gate.** Before the agent edits `package.json` or installs anything, show the
   Debricked `check_dependency_policy_compliance` MCP call, the exact versioned npm PURL, and the
   returned policy decision. If the result is blocked, inconclusive, or unavailable, show where the
   agent stops. Approve any alternatives (up to five) before the agent checks them.
3. **Change review.** After editing, show the actual Fortify Change Review invocation and its result
   for the final feature diff. If you have to select the skill or issue a separate command, show
   that step rather than implying it ran automatically.
4. **Validation.** Show the focused test results and decode one generated PNG with a trusted offline
   reader.
5. **Recap.** Ask the agent what each check verified, any limitations, and whether the demo
   completed.

## Expected evidence

| Checkpoint | What the audience should see in the session |
| --- | --- |
| Dependency gate | MCP tool call, exact PURL, and policy decision before any dependency change |
| Change review | `fortify-change-review` run against the final diff, including any reruns after fixes |
| Tests | Commands actually run and their pass/fail output |
| Recap | Honest summary, including anything skipped or unavailable |

Neither the AI review nor the tests count as human review. Keep full transcripts and credentials
out of Git.

## Alternative — patch-based change review

To demonstrate only the change review, apply a committed patch fixture that introduces a
vulnerability into the working tree, ask the agent to run `/fortify-change-review`, then revert the
patch. The skill identifies the current working-tree diff for you.

```powershell
pwsh -File .\bin\fortify-demo-vulns.ps1 list
pwsh -File .\bin\fortify-demo-vulns.ps1 apply --demo "cwe-89-username-lookup, cwe-918-newsletter-template"
# Ask the agent: /fortify-change-review
pwsh -File .\bin\fortify-demo-vulns.ps1 revert --demo "cwe-89-username-lookup, cwe-918-newsletter-template"
```

| Demo ID | Change introduced | Expected review focus |
| --- | --- | --- |
| `cwe-89-username-lookup` | Replaces a parameterized username lookup with raw SQL string interpolation | SQL injection |
| `cwe-918-newsletter-template` | Fetches a user-controlled newsletter template URL server-side | SSRF |

## Talking points

- Both checks run inside the developer's loop, before code reaches a pull request or a full scan.
- The policy decision comes from the organization's live Fortify SCA policy, not from the model.
- AI change review complements, and does not replace, SAST/SCA scans and human review.

## Cleanup

Discard the exercise: `git switch -` back to your starting branch, then delete the disposable branch
with `git branch -D demo/secure-ai-coding`. For the patch-based variant, run the `revert` command above.
