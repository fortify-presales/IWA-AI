import type { HeadlessInventoryAgentOptions, InventoryAgentProduct } from '@iwa/agent';
import { HeadlessInventoryAgent } from '@iwa/agent';
import type { InventoryAgentRun } from '../models/InventoryAgentRun.js';
import { inventoryService } from '../services/InventoryService.js';
import { inventoryAgentRunService, InventoryAgentRunService } from '../services/InventoryAgentRunService.js';
import { simulatedSupplierService, SimulatedSupplierService } from '../services/SimulatedSupplierService.js';
import { logger } from '../utils/logger.js';

export interface InventoryAgentSchedulerOptions {
  enabled?: boolean;
  intervalMs?: number;
  retries?: number;
  maxSteps?: number;
  maxDurationMs?: number;
  apiKey?: string;
  modelName?: string;
  invokeModel?: HeadlessInventoryAgentOptions['invokeModel'];
  runService?: InventoryAgentRunService;
  supplierService?: SimulatedSupplierService;
  inspectInventory?: () => Promise<InventoryAgentProduct[]>;
}

export class InventoryAgentScheduler {
  private readonly options: InventoryAgentSchedulerOptions;
  private timer: NodeJS.Timeout | undefined;
  private activeRun: Promise<InventoryAgentRun> | undefined;

  constructor(options: InventoryAgentSchedulerOptions = {}) {
    this.options = options;
  }

  start() {
    if (this.options.enabled !== true) {
      logger.info('Headless inventory scheduler is disabled');
      return;
    }
    if (!this.options.invokeModel && !(
      this.options.apiKey?.trim()
      || process.env.INVENTORY_AGENT_OPENAI_API_KEY?.trim()
      || process.env.OPENAI_API_KEY?.trim()
    )) {
      logger.warn('Headless inventory scheduler is enabled but no LLM API key is configured; scheduler was not started');
      return;
    }
    if (this.timer) return;

    const intervalMs = this.options.intervalMs ?? 3_600_000;
    if (!Number.isSafeInteger(intervalMs) || intervalMs < 1_000) {
      throw new Error('INVENTORY_AGENT_INTERVAL_MS must be a whole number of at least 1000');
    }
    this.timer = setInterval(() => {
      void this.runOnce().catch((error: unknown) => {
        logger.error(`Headless inventory scheduled run failed: ${error instanceof Error ? error.message : String(error)}`);
      });
    }, intervalMs);
    this.timer.unref();
    logger.info(`Headless inventory scheduler started with ${intervalMs}ms interval`);
  }

  async stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
    if (this.activeRun) await this.activeRun;
    logger.info('Headless inventory scheduler stopped');
  }

  async recoverInterruptedRuns() {
    const recovered = await (this.options.runService ?? inventoryAgentRunService).recoverInterruptedRuns();
    if (recovered > 0) logger.warn(`Marked ${recovered} interrupted inventory agent run(s) failed`);
  }

  async runOnce(): Promise<InventoryAgentRun> {
    if (this.activeRun) throw new Error('An inventory agent run is already in progress');
    const execution = this.executeRun();
    this.activeRun = execution;
    try {
      return await execution;
    } finally {
      this.activeRun = undefined;
    }
  }

  private async executeRun() {
    const runService = this.options.runService ?? inventoryAgentRunService;
    const supplierService = this.options.supplierService ?? simulatedSupplierService;
    const run = await runService.create();
    const retries = this.options.retries ?? 1;
    if (!Number.isSafeInteger(retries) || retries < 0 || retries > 5) {
      await runService.fail(run, 'INVENTORY_AGENT_RETRIES must be a whole number between 0 and 5');
      return run;
    }

    for (let attempt = 0; attempt <= retries; attempt += 1) {
      await runService.startAttempt(run);
      try {
        const agent = new HeadlessInventoryAgent({
          apiKey: this.options.apiKey,
          modelName: this.options.modelName,
          invokeModel: this.options.invokeModel,
          maxSteps: this.options.maxSteps,
          maxDurationMs: this.options.maxDurationMs,
          inspectInventory: this.options.inspectInventory ?? (async () => {
            const products = await inventoryService.list();
            return products.map((product) => ({
              id: product.id,
              name: product.name,
              description: product.description,
              stockLevel: product.stockLevel,
              lowStockThreshold: product.lowStockThreshold,
            }));
          }),
          submitPurchaseOrder: async (order) => supplierService.submit(run.id, order),
          recordToolCall: async (tool, input, output) => runService.recordToolCall(run, tool, input, output),
        });
        const summary = await agent.run(run.id);
        return await runService.complete(run, summary);
      } catch (error) {
        await runService.recordError(run, error);
        logger.error(`Inventory agent run ${run.id} attempt ${attempt + 1} failed: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    return runService.fail(run);
  }
}
