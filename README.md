[![Build and Test](https://github.com/fortify-presales/IWA-AI/actions/workflows/ci.yml/badge.svg)](https://github.com/fortify-presales/IWA-AI/actions/workflows/ci.yml)
[![Fortify on Demand Scan](https://github.com/fortify-presales/IWA-AI/actions/workflows/fod.yml/badge.svg)](https://github.com/fortify-presales/IWA-AI/actions/workflows/fod.yml)
[![Fortify ScanCentral Scan](https://github.com/fortify-presales/IWA-AI/actions/workflows/scancentral.yml/badge.svg)](https://github.com/fortify-presales/IWA-AI/actions/workflows/scancentral.yml)

# IWA-AI

A Fortify reference application for securing agentic coding workflows.

> ⚠️ **WARNING: This application is INTENTIONALLY VULNERABLE. DO NOT deploy to the internet or any production environment.**
> It is designed solely for security training, demonstrations, and testing of SAST/DAST/SCA tools.

## Overview

IWA-AI is a deliberately insecure e-commerce web application — a Node.js/TypeScript port of the
[IWA-Java](https://github.com/fortify/IWA-Java) Spring Boot demo app by OpenText/Fortify, with additional
agentic capabilities. It is used to demonstrate and teach application security tools including:

- **Fortify SAST** — finds code-level vulnerabilities
- **Fortify DAST** — finds runtime vulnerabilities
- **Fortify Software Composition Analysis (SCA)** — open-source vulnerability scanning
- **Fortify on Demand (FoD)** — cloud-based SAST/DAST
- **ScanCentral SAST/DAST** — enterprise SAST/DAST scanning
- **Fortify Agentic Analyzer** — AI-powered security analysis ([execution runbook](docs/faa-execution.md))

All vulnerabilities are **intentional and must be preserved** for teaching purposes.

## Prerequisites

- Node.js 20 LTS
- npm 10+

## Installation

```bash
npm install
cp .env.example .env
```

## Running

### Development

```bash
npm run dev
# App runs on http://localhost:8888
# React UI is served at http://localhost:8888/app/
```

### Production

```bash
npm run build
npm start
# App runs on http://localhost:8080
# React UI is served at http://localhost:8080/app/
```

### Docker

```bash
docker-compose up
# App runs on http://localhost:8080
# React UI is served at http://localhost:8080/app/
```

### Azure Web App Deployment

See [DEPLOY.md](DEPLOY.md) for deployment via the Railway CLI or to Azure App Service.

## Seeded Credentials

| Username | Password     | Role(s)               |
| -------- | ------------ | --------------------- |
| admin    | Password123! | ROLE_ADMIN, ROLE_USER |
| user1    | Password123! | ROLE_USER             |
| user2    | Password123! | ROLE_USER             |
| api      | Password123! | ROLE_API              |
| test     | Password123! | ROLE_TEST             |

## Ports

| Profile     | Port |
| ----------- | ---- |
| development | 8888 |
| production  | 8080 |

## API

REST API available at `/api/v3/` with OpenAPI docs at `/swagger-ui`.

Key endpoints:

- `POST /api/v3/site/sign-in` — Authenticate and receive JWT
- `GET /api/v3/products` — Browse products
- `GET /api/v3/users` — User management (auth required)

### Inventory management

Sign in as an administrator and open **Admin → Inventory** (`/app/admin/inventory`) to view stock,
low-stock indicators, and movement history, or adjust a product's stock and threshold. A product is
low-stock when its quantity is at or below its threshold; the default threshold is 5. Changes record
the administrator, quantity change, and resulting stock. A stale adjustment is rejected so the
administrator can refresh before retrying.

The admin-session endpoints are `GET /api/v3/admin/inventory`,
`GET /api/v3/admin/inventory/:productId/movements`, and `PUT /api/v3/admin/inventory/:productId`.
The PUT body contains non-negative integers `stockLevel`, `lowStockThreshold`, and
`expectedStockLevel` (the value last read), and the request must send the session-bound token from
`GET /api/v3/admin/inventory/csrf-token` in the `X-CSRF-Token` header. Administrators can also change stock through the
existing bearer-authenticated product update endpoint; these changes are recorded in the same
history, and `inStock` must agree with the resulting quantity. API-role users cannot change stock.
The inventory endpoints reject cross-origin browser requests, independently of the application's
intentionally insecure global CSRF configuration.

Checkout records positive-quantity stock movements atomically with the order and rejects
insufficient stock. Rejected checkout preserves cart quantities so the customer can adjust and retry.
The intentionally vulnerable negative-quantity cart demonstration is preserved:
negative lines still affect the order total but never increase stock. Existing API orders with an
empty cart remain supported. Existing SQLite databases receive the threshold column on startup;
initial demo data is seeded only when no users exist.

### Headless inventory reordering agent

The headless agent runs without a chat session and writes run history and simulated purchase orders
to the API's SQLite database. It calls the configured OpenAI model for inference; its
supplier tool only creates local records and never contacts a supplier or changes stock. A missing
LLM key does not prevent API startup.

Enable the scheduler in the API container with:

```bash
INVENTORY_AGENT_ENABLED=true
INVENTORY_AGENT_OPENAI_API_KEY=...
INVENTORY_AGENT_MODEL=gpt-4o-mini
INVENTORY_AGENT_INTERVAL_MS=3600000
INVENTORY_AGENT_RETRIES=1
INVENTORY_AGENT_MAX_STEPS=8
INVENTORY_AGENT_MAX_DURATION_MS=60000
```

`INVENTORY_AGENT_OPENAI_API_KEY` falls back to `OPENAI_API_KEY`; `INVENTORY_AGENT_MODEL` falls back
to `OPENAI_MODEL`. The scheduler is disabled by default and logs a warning instead of starting when
enabled without a key. It is designed for one API process using the same persistent SQLite volume as
the application. Do not enable it on multiple replicas: there is no distributed scheduler lease.
The scheduler stops with the API on graceful `SIGINT`/`SIGTERM` shutdown.
When enabled in development, startup preserves the SQLite database so worker run and order history
survive API restarts; test startup continues to recreate its database.

Before running either CLI command on a fresh database or one created before this feature, start the
rebuilt API once so it creates the worker tables. To preserve existing data, use
`NODE_ENV=production` and `INVENTORY_AGENT_ENABLED=false` for this initialization; default
development startup with the scheduler disabled recreates the schema. Once startup completes, you can
stop the API. Use the same `DATABASE_URL` for the API and CLI if you override the default.

Run a controlled one-shot job against the initialized database, or inspect recent run and order records:

```bash
npm run inventory-agent:run -w @iwa/api
npm run inventory-agent:status -w @iwa/api
```

The one-shot command uses the same bounded worker and requires an LLM key. Run it when the scheduled
worker is idle; there is no cross-process lease. On API startup, interrupted runs are marked failed
and their persisted tool calls, errors, and simulated orders remain available through the status
command. These records are durable only while the SQLite volume is retained; the documented
reset-on-start deployment option deletes them.

## AI Assistant (Olive) Browser Setup

The `/app/assistant/setup` page saves an OpenAI API key in browser `localStorage` for demos. The `/app/assistant` page reads the saved browser key and sends it to `POST /api/v3/agent/chat` as `X-OpenAI-API-Key`.

For public deployments, do not configure `OPENAI_API_KEY` in the container environment. This prevents visitors from using your private server-side key.

For private demos, you can still allow a shared server-side key by setting both variables in the container environment:

```bash
OPENAI_API_KEY=sk-...
ALLOW_SERVER_OPENAI_API_KEY=true
```

Without `ALLOW_SERVER_OPENAI_API_KEY=true`, the API ignores the server environment key and requires the browser-provided key.

Because this is an intentionally vulnerable app with XSS demos, use a restricted or disposable OpenAI project key for browser setup.

## Intentional Vulnerabilities

Visit `/app/vulnerabilities` in the running app for the full list of planted vulnerabilities with reproduction steps.
Legacy browser routes redirect to their React `/app/*` equivalents during the frontend migration.
See the [vulnerability catalog](docs/vulnerabilities.md) for exact exploitation payloads, and
[DEMO.md](DEMO.md) for the Fortify demo scenarios: secure AI-assisted coding, assisted remediation
with Fortify Aviator, and agentic analysis with FAA.

## Frontend Runtime

The application UI is built with React and TypeScript from `frontend/src/` into `public/app/`. EJS, jQuery, Bootstrap, and legacy browser plugins are no longer part of the runtime. The `views/` directory is retained as historical training reference while intentionally vulnerable behaviors are preserved in the React frontend and backend routes.

## Fortify Scan Instructions

These local scan helpers use PowerShell 7 (`pwsh`) and work on Windows, macOS, and Linux.
Install and authenticate the required Fortify or Debricked CLI before running the relevant
command. The FAA helper uses the checked-in FoD/SSC custom actions and an existing authenticated
`fcli` session; its release/application-version targets can be overridden with PowerShell parameters.

```powershell
# Fortify SCA/SAST
pwsh -File .\bin\sast-scan.ps1

# ScanCentral SAST
pwsh -File .\bin\scancentral-sast-scan.ps1

# Debricked SCA (defaults to iwa-ai; use -Repository for an existing project with a different name)
pwsh -File .\bin\debricked-scan.ps1

# Fortify Agentic Analyzer (choose both, ssc, or fod)
pwsh -File .\bin\faa-scan.ps1 -Target fod
```

## Secure AI-Assisted Coding Across IDEs

The [walkthrough](docs/demos/01-secure-ai-assisted-coding.md) uses the same [agent instructions](AGENTS.md)
in any client that can read workspace instructions, call local STDIO MCP tools, and run the actual
Fortify Change Review skill. Install and verify both tools in the coding agent you plan to use;
MCP support alone does not provide the review skill.

1. Install the current [Fortify SCA CLI](https://docs.debricked.com/tools-and-integrations/cli/debricked-cli/configure-mcp-servers).
   Confirm that the repository is registered and has a policy in an authorized Fortify SCA workspace.
   Sign in locally with `debricked auth login`. Do not put an access token in workspace settings.
2. Add a local STDIO MCP server named `debricked` in your client's MCP settings. Set the command to
   the installed `debricked` executable (use its full path if the IDE cannot find it) and the arguments
   to `["mcp", "start"]`. Use the repository root as the working directory if the client exposes that
   setting. Use the client's configuration format: e.g., `.vscode/mcp.json` with `servers` in
   VS Code, `.cursor/mcp.json` with `mcpServers` in Cursor, or [JetBrains AI Assistant's STDIO settings](https://www.jetbrains.com/help/ai-assistant/mcp.html#connect-to-an-mcp-server).
   Keep MCP settings local. The CLI's `mcp setup` command also writes client-specific instructions;
   manual setup avoids duplicating the shared instructions.
3. Start a fresh agent session at the repository root. Verify that it reads `AGENTS.md`, or attach it
   explicitly if the client does not load it automatically. Check that the enabled MCP tool list
   includes `check_dependency_policy_compliance`. Install or enable a trusted copy of the
   `fortify-change-review` skill through the client's skill mechanism. Use the slash command if
   provided, or invoke the same installed skill through the client's skill picker or agent interface.

If a client cannot run either live check, use a client that can for the full demo. Instructions
don't enforce or verify tool use; show the actual tool invocation and result in the session.

## End-to-End Tests

```bash
npm run test:e2e
```

The Playwright suite builds the application, starts an isolated test server on port `8890`, and uses `data/e2e.sqlite` as its test database.

## Security Policy

This repository is **intentionally vulnerable** and is **out of scope** for vulnerability reports.
See [SECURITY.md](SECURITY.md) for details.

## License

Apache-2.0 — see [LICENSE](LICENSE).
