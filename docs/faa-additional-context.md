# IWA-AI application context

## Purpose

IWA-AI is an intentionally vulnerable e-commerce and pharmacy application
for security training and tool demonstrations. Its training purpose does not
make reachable weaknesses false positives or a security control. Seeded demo
data does not establish that every deployment contains only synthetic data.

## Architecture and entry points

The application is a Node.js/TypeScript monorepo with an Express API, a React
single-page application, and SQLite persistence through Sequelize. The browser
application is served under `/app`; REST endpoints are under `/api/v3`. Other
entry points include server-rendered web routes, static uploads, and the
interactive and headless LLM agents.

JWT and browser-session authentication are both present. Authorization and
resource-access requirements depend on the route and operation; the presence
of these authentication mechanisms does not imply uniform enforcement.

## Intended trust and business boundaries

Customer operations should be limited to resources the customer is authorized
to access. Administrative inventory changes should require administrator
authority. Inventory updates are expected to preserve stock and audit-history
consistency. These are intended boundaries, not claims that every code path
enforces them.

Browser input, chat messages, product names and descriptions, uploaded files,
fetched content, and tool results may be untrusted. Persisting or retrieving
content does not change its trust level or make it safe to interpret as
instructions.

## Interactive assistant

The interactive Olive assistant uses hosted OpenAI inference and backend tools
for order lookup, shipping-address updates, product search, review creation,
URL fetching, and file downloads. Some tools require a signed-in user; tool
availability and backend authorization are separate concerns. Model-generated
tool arguments cross into backend operations and should not be treated as
independently authorized.

The application supports a browser-supplied model key and an optional
server-side key configuration. Actual key values and provider account
configuration are deployment-specific and are not documented here.

## Headless inventory agent

The headless inventory agent has no interactive user session. It can run from
an opt-in API-process scheduler or a one-shot CLI using the API's database. It
inspects inventory and product descriptions, then may create simulated
purchase-order records. Runs, tool calls, errors, and simulated orders are
persisted.

Supplier operations create local records only: they do not contact a supplier,
charge money, or update stock. Hosted model inference is a real outbound
interaction. The scheduler is disabled by default, overlap prevention is
process-local rather than a distributed lease, and retries may occur after
earlier actions have been persisted.

## Deployment-specific information

The repository documents Railway as a test deployment platform, but ingress
restrictions, deployed feature settings, replica count, database-volume
retention, outbound network controls, and any external access gateway must be
verified for the particular target. No such deployment mitigation is assumed
here.
