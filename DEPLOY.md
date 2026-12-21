# Deploy IWA-AI

> **Warning:** IWA Pharmacy Direct is intentionally vulnerable. Deploy it only to an isolated training or demonstration environment. Do not expose it to the public internet or use it for production workloads.

## Deploy to Railway with the CLI

Railway builds the container remotely from the repository's root `Dockerfile`. You don't need Docker Desktop, a container registry, or a GitHub Actions workflow.

### First deployment

1. Use a clean checkout with no local credentials, runtime data, or scan reports. From the repository root, install the Railway CLI with npm and sign in:

   ```powershell
   npm install --global @railway/cli
   railway login
   ```

2. Run `railway link` and select the Railway project and isolated test environment. If you need a new project, run `railway init` instead. For a new service, create an empty `iwa-ai` service:

   ```powershell
   railway add --service iwa-ai
   ```

   If the service already exists, select it with `railway link` and use its name in the commands below.

3. Check that the CLI is linked to the intended project and environment, then upload and deploy:

   ```powershell
   railway status
   railway up --service iwa-ai
   ```

   Run this from the repository root so the upload contains the Dockerfile and all npm workspaces. The CLI respects `.gitignore`; don't bypass it with `--no-gitignore`. Railway streams the deployment logs and detects the root Dockerfile.

### Verify without a public domain

Leave public networking disabled. The app uses `PORT`, with `8080` as the container default. In the service's **Settings**, set the healthcheck path to `/api/v3/site/status` if you want Railway to check readiness on deploy. To verify the running app yourself, open a shell with `railway ssh --service iwa-ai` and run:

```sh
node -e 'fetch("http://127.0.0.1:" + (process.env.PORT || 8080) + "/api/v3/site/status").then(r => { console.log(r.status); process.exitCode = r.ok ? 0 : 1 })'
```

Expect HTTP `200`. For browser testing, use [Railway SSH port forwarding](https://docs.railway.com/cli/ssh#forward-a-port-with-ssh--l) and open `/app/` or `/swagger-ui/` on the forwarded local port.

### Redeploy, stop, and manage demo data

- **Redeploy:** From the repository root, run `railway up --service iwa-ai` again to build from the current source. A restart does not upload source or rebuild the image.
- **Stop:** Verify the linked environment with `railway status`, then run `railway down --service iwa-ai` and confirm. This removes the latest successful deployment, not the service or project.
- **Data:** The default SQLite databases and uploads are under `/app/data`. Treat them as disposable unless you attach a volume there. Set `RESET_DATA_ON_START=true` only when you want every container start to clear the demo databases, uploads, and restore files, even on a volume.

The [nightly restart workflow](.github/workflows/restart-railway.yml) is for internal project use only. It is not needed for CLI deployments.

See the [Railway CLI guide](https://docs.railway.com/cli) for more commands.

## Deploy to Azure App Service

This guide deploys the application as a Linux custom container on Azure App Service. The GitHub Actions workflow builds an image, pushes it to GitHub Container Registry (GHCR), and configures the Web App to use the image tagged with the commit SHA.

### Prerequisites

- An Azure subscription with permission to create an App Service plan, Web App, and Microsoft Entra service principal.
- A GitHub repository or fork with GitHub Actions enabled.
- Azure CLI authenticated to the target subscription, or access to Azure Cloud Shell.

### GitHub Container Image Name

The deployment workflow derives the image name from the repository that runs it. Its value is `ghcr.io/<repository-owner>/<repository-name>`, converted to lowercase.

For example:

| Repository                | Image                             |
| ------------------------- | --------------------------------- |
| `fortify-presales/IWA-AI` | `ghcr.io/fortify-presales/iwa-ai` |
| `example-org/IWA-AI`      | `ghcr.io/example-org/iwa-ai`      |
| `alex/iwa-demo`           | `ghcr.io/alex/iwa-demo`           |

After a repository rename, the workflow publishes to a new GHCR image name. Update any external consumers once the new image is available.

If you deploy from a fork, configure the Azure Web App to pull the image created under the fork owner's namespace. Ensure the fork owner or organization allows GitHub Actions to create packages and that the resulting GHCR package is public. The workflow already grants its `GITHUB_TOKEN` the `packages: write` permission needed to publish the image.

### Create the Web App

Create a **Linux Web App for Containers** in Azure App Service. The App Service plan and Web App must both be in the same resource group.

In the Azure portal:

1. Create an App Service plan using Linux.
2. Create a Web App using the **Container** publishing model on that plan.
3. In the Web App's **Environment variables** settings, add `WEBSITES_PORT` with the value `8080`.
4. In **Deployment Center** or **Container settings**, configure a public image temporarily, such as `ghcr.io/<repository-owner>/<repository-name>:latest`. Use the image name from [GitHub Container Image Name](#github-container-image-name). The GitHub Actions workflow replaces it with an immutable commit tag on its first run.

The application listens on port `8080`. Azure App Service must have `WEBSITES_PORT=8080` so its reverse proxy can reach the container.

### Create GitHub Deployment Credentials

The workflow uses Azure Resource Manager authentication instead of an App Service publish profile. In Azure Cloud Shell or a local terminal, create a service principal with access only to the Web App.

```bash
az ad sp create-for-rbac \
  --name "iwa-nodejs-github-deploy" \
  --role Contributor \
  --scopes "/subscriptions/<subscription-id>/resourceGroups/<resource-group>/providers/Microsoft.Web/sites/<web-app-name>" \
  --sdk-auth
```

Replace the placeholders with the target Azure values. The command prints a JSON document containing a client secret. Copy the complete JSON output immediately and do not commit or otherwise share it.

### Configure Repository Secrets

In GitHub, open **Settings** > **Secrets and variables** > **Actions**, then add these repository secrets:

| Secret                 | Value                                                            |
| ---------------------- | ---------------------------------------------------------------- |
| `AZURE_CREDENTIALS`    | Complete JSON output from `az ad sp create-for-rbac --sdk-auth`. |
| `AZURE_RESOURCE_GROUP` | Azure resource group that contains the Web App.                  |
| `AZURE_WEBAPP_NAME`    | Name of the Linux container Web App.                             |

The GHCR package produced by your repository must be public. For a private image, configure registry credentials on the Web App before deploying.

### Deploy

Push a commit to `main`, or run **Deploy to Azure Web App** manually from the repository's **Actions** tab. The workflow in [`.github/workflows/deploy-azure.yml`](.github/workflows/deploy-azure.yml) performs these steps:

1. Builds the Docker image from the repository `Dockerfile`.
2. Pushes `latest` and the immutable Git commit SHA tag to GHCR.
3. Authenticates to Azure with `AZURE_CREDENTIALS`.
4. Updates the Web App's container configuration to the SHA-tagged image.

Azure restarts the Web App after its container configuration changes. Open the Web App's default domain in the Azure portal after the new container starts.

### Troubleshooting

| Symptom                                           | Check                                                                                                                                                           |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The workflow cannot authenticate to Azure.        | Recreate `AZURE_CREDENTIALS`, verify the service principal has the Contributor role on the Web App, and confirm the secret contains the complete JSON document. |
| Azure cannot pull the image.                      | Confirm the image and SHA tag exist in GHCR. For a private package, configure registry credentials on the Web App.                                              |
| The container starts but the site is unavailable. | Verify the Web App has `WEBSITES_PORT=8080`, then inspect **Log stream** or container logs in Azure.                                                            |
| The old image is still running.                   | Confirm the workflow completed its `Update Azure Web App container image` step and wait for the App Service restart and image pull to finish.                   |

## Run the Headless Inventory Agent on Railway

The headless inventory agent runs inside the API container and stores run history and simulated
purchase orders in the API's SQLite database. It calls the configured OpenAI model for inference;
its supplier operation only writes local simulated records. Use synthetic inventory data for a live
model run.

### Run a one-shot job

1. [Deploy the current source with the Railway CLI](#deploy-to-railway-with-the-cli) to the test API service.
   Wait for the deployment to finish.
2. Set `INVENTORY_AGENT_OPENAI_API_KEY` as a secret on that API service. The agent also accepts
   `OPENAI_API_KEY`; optionally set `INVENTORY_AGENT_MODEL` (default: `gpt-4o-mini`).
3. Keep `INVENTORY_AGENT_ENABLED=false` so the scheduler does not start. Wait for the API startup
   logs to report `Database synchronized`, which confirms the worker tables have been created.
4. From a terminal linked to the Railway project, open a shell in the running API service:

   ```bash
   railway ssh --environment "<test-environment>" --service "<api-service>"
   ```

5. In the container, check the worker status, run one job, then check the recorded result:

   ```bash
   cd /app
   node dist/workers/inventoryAgentWorker.js --status
   node dist/workers/inventoryAgentWorker.js
   node dist/workers/inventoryAgentWorker.js --status
   ```

Run the command when no scheduled job is active. The CLI uses the API's configured SQLite database
and does not create its tables itself. A completed run with no simulated orders can be a valid
outcome if no products need reordering.

### Enable scheduled runs

After confirming a one-shot run, set `INVENTORY_AGENT_ENABLED=true` on the API service and configure
`INVENTORY_AGENT_INTERVAL_MS` as needed (default: `3600000`, one hour). Keep the service at one
replica; the scheduler has no distributed lease. Attach a persistent volume at `/app/data` if run
history must survive restarts, and disable `RESET_DATA_ON_START` if that history must not be deleted
at startup. With the reset option enabled, a restart—including the nightly reset—deletes the
database and the agent's run and order history.
