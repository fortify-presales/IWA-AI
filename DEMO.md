# IWA-AI Fortify Demo Guide

> ⚠️ **WARNING: For educational/demo use only. Do NOT use against real systems.**

IWA-AI (the **IWA Pharmacy Direct** storefront) is an intentionally vulnerable Node.js/TypeScript
application for demonstrating Fortify in AI-assisted development. Start here to choose a scenario.

## Scenarios

| # | Scenario | What it shows | Key prerequisites | Time |
| - | -------- | ------------- | ----------------- | ---- |
| 1 | [Secure AI-assisted coding](docs/demos/01-secure-ai-assisted-coding.md) | A coding agent checks a new dependency against live Fortify SCA policy and runs a Fortify Change Review on its own diff | Agent with MCP + skills, Debricked CLI | 15–25 min |
| 2 | [Aviator remediation pull request from CI](docs/demos/02-aviator-pull-request.md) | A feature branch with example vulnerabilities is scanned, and Aviator opens a fix pull request back into it | FoD or SSC with Aviator, GitHub Actions | 10 min + scan |
| 3 | [Aviator remediation in the IDE](docs/demos/03-aviator-ide-remediation.md) | A developer previews and selectively applies Aviator fixes for an existing finding with `fcli` or `/fortify-remediate` | Scanned FoD release or SSC version with Aviator, `fcli` session | 10–15 min |
| 4 | [Agentic analysis with FAA](docs/demos/04-agentic-analysis-faa.md) | Fortify Agentic Analyzer finding AI-agent and business-logic flaws, and risk-based PR selection | `fcli` session, FAA runtime | 15–20 min + scan |

Each scenario guide follows the same structure: prerequisites, reset, presenter steps, expected
evidence, talking points, and cleanup.

## Shared setup

```powershell
npm install
npm run dev
# React UI:   http://localhost:8888/app/
# Swagger UI: http://localhost:8888/swagger-ui/
# Seeded credentials: admin/Password123!, user1/Password123! (TOTP MFA enabled)
```

See the [README](README.md) for Docker, environment variables, and scan helpers, and
[Secure AI-Assisted Coding Across IDEs](README.md#secure-ai-assisted-coding-across-ides) for agent setup.

## Reference

- [Vulnerability catalog](docs/vulnerabilities.md): exact payloads and expected results for every
  intentional vulnerability, including how to get an MFA-enabled auth token. Use it for manual
  exploitation and to reproduce findings during any scenario.
- [FAA execution runbook](docs/faa-execution.md) and [FAA application context](docs/faa-additional-context.md).
- [Spec 099 — Fortify demo workflows](specs/099-fortify-demo-workflows/spec.md).
