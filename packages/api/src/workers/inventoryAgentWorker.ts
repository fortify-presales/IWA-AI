import { pathToFileURL } from 'node:url';
import { env } from '../config/env.js';
import { sequelize } from '../config/database.js';
import { inventoryAgentRunService } from '../services/InventoryAgentRunService.js';
import { simulatedSupplierService } from '../services/SimulatedSupplierService.js';
import { InventoryAgentScheduler } from './InventoryAgentScheduler.js';

export function createInventoryAgentScheduler() {
  return new InventoryAgentScheduler({
    enabled: env.inventoryAgentEnabled,
    intervalMs: env.inventoryAgentIntervalMs,
    retries: env.inventoryAgentRetries,
    maxSteps: env.inventoryAgentMaxSteps,
    maxDurationMs: env.inventoryAgentMaxDurationMs,
    apiKey: env.inventoryAgentApiKey,
    modelName: env.inventoryAgentModel,
  });
}

async function main() {
  await sequelize.authenticate();

  if (process.argv.includes('--status')) {
    const runs = await inventoryAgentRunService.latest();
    const orders = await simulatedSupplierService.latest();
    console.log(JSON.stringify({ runs, orders }, null, 2));
    return;
  }

  const scheduler = createInventoryAgentScheduler();
  const run = await scheduler.runOnce();
  console.log(JSON.stringify(run.toJSON(), null, 2));
  if (run.status !== 'completed') process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void main()
    .catch((error: unknown) => {
      console.error(`Inventory agent worker failed: ${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
    })
    .finally(async () => {
      await sequelize.close();
    });
}
