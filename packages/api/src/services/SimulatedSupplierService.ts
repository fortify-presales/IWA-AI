import { randomUUID } from 'node:crypto';
import type { InventoryAgentOrder, InventoryAgentOrderResult } from '@iwa/agent';
import { SimulatedPurchaseOrder } from '../models/SimulatedPurchaseOrder.js';

export class SimulatedSupplierService {
  async submit(runId: string, order: InventoryAgentOrder): Promise<InventoryAgentOrderResult> {
    const id = randomUUID();
    const reference = `SIM-${id}`;
    // INSECURE: each retry creates another simulated order without an idempotency check (CWE-841)
    // Purpose: demonstrates duplicate state-changing actions when an autonomous job retries
    // Fix: persist an idempotency key and the side effect atomically with job progress
    const persisted = await SimulatedPurchaseOrder.create({
      id,
      runId,
      reference,
      supplier: order.supplier,
      lines: order.lines,
      status: 'submitted',
    });
    return {
      id: persisted.id,
      reference: persisted.reference,
      supplier: persisted.supplier,
      lines: persisted.lines,
    };
  }

  async latest(limit = 20) {
    return SimulatedPurchaseOrder.findAll({ order: [['createdAt', 'DESC']], limit });
  }
}

export const simulatedSupplierService = new SimulatedSupplierService();
