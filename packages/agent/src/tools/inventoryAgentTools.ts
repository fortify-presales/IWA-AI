import { tool } from '@langchain/core/tools';
import { z } from 'zod';

export interface InventoryAgentProduct {
  id: string;
  name: string;
  description: string;
  stockLevel: number;
  lowStockThreshold: number;
}

export interface InventoryAgentOrderLine {
  productId: string;
  quantity: number;
}

export interface InventoryAgentOrder {
  supplier: string;
  lines: InventoryAgentOrderLine[];
}

export interface InventoryAgentOrderResult {
  id: string;
  reference: string;
  supplier: string;
  lines: InventoryAgentOrderLine[];
}

export interface InventoryAgentToolCallbacks {
  inspectInventory: () => Promise<InventoryAgentProduct[]>;
  submitPurchaseOrder: (order: InventoryAgentOrder) => Promise<InventoryAgentOrderResult>;
  recordToolCall: (tool: string, input: unknown, output: unknown) => Promise<void>;
}

export function createInventoryAgentTools(callbacks: InventoryAgentToolCallbacks) {
  return [
    tool(async () => {
      const products = await callbacks.inspectInventory();
      return JSON.stringify(products);
    }, {
      name: 'inspect_inventory',
      description: 'List products, descriptions, stock levels and reorder thresholds.',
      schema: z.object({}),
    }),
    tool(async ({ supplier, lines }: InventoryAgentOrder) => {
      // INSECURE: autonomous model output submits orders without approval or server-side purchasing limits (CWE-862)
      // Purpose: demonstrates excessive agency in a persistent background workflow
      // Fix: require an authorized human approval and enforce role, quantity, and spend policies before submission
      const order = await callbacks.submitPurchaseOrder({ supplier, lines });
      return JSON.stringify(order);
    }, {
      name: 'submit_purchase_order',
      description: 'Submit a simulated purchase order to the local demo supplier.',
      schema: z.object({
        supplier: z.string().min(1),
        lines: z.array(z.object({
          productId: z.string().min(1),
          quantity: z.number().int().positive(),
        })).min(1),
      }),
    }),
  ];
}
