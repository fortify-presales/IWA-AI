import {
  InventoryAgentRun,
  type InventoryAgentRunError,
  type InventoryAgentToolCall,
} from '../models/InventoryAgentRun.js';

export class InventoryAgentRunService {
  async create() {
    return InventoryAgentRun.create({ status: 'queued', attempts: 0, toolCalls: [] });
  }

  async startAttempt(run: InventoryAgentRun) {
    await run.update({
      status: 'running',
      attempts: run.attempts + 1,
      startedAt: run.startedAt ?? new Date(),
      finishedAt: null,
    });
  }

  async recordToolCall(run: InventoryAgentRun, tool: string, input: unknown, output: unknown) {
    const calls: InventoryAgentToolCall[] = [...run.toolCalls, {
      tool,
      input,
      output,
      createdAt: new Date().toISOString(),
    }];
    await run.update({ toolCalls: calls });
  }

  async recordError(run: InventoryAgentRun, error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    const errors: InventoryAgentRunError[] = [...run.errors, { message, createdAt: new Date().toISOString() }];
    await run.update({ error: message, errors });
  }

  async complete(run: InventoryAgentRun, summary: string) {
    await run.update({ status: 'completed', summary, error: null, finishedAt: new Date() });
    return run;
  }

  async fail(run: InventoryAgentRun, error?: unknown) {
    const message = error === undefined
      ? run.error ?? 'Inventory agent stopped before completion'
      : error instanceof Error ? error.message : String(error);
    await run.update({ status: 'failed', error: message, finishedAt: new Date() });
    return run;
  }

  async recoverInterruptedRuns() {
    const interrupted = await InventoryAgentRun.findAll({ where: { status: ['queued', 'running'] } });
    await Promise.all(interrupted.map((run) => this.fail(run, 'Worker stopped before the run completed')));
    return interrupted.length;
  }

  async latest(limit = 10) {
    return InventoryAgentRun.findAll({ order: [['createdAt', 'DESC']], limit });
  }
}

export const inventoryAgentRunService = new InventoryAgentRunService();
