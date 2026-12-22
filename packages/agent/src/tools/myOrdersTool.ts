import { tool } from '@langchain/core/tools';
import { z } from 'zod';

export type MyOrdersLookup = () => Promise<Record<string, unknown>[]>;

export function createMyOrdersTool(listMyOrders: MyOrdersLookup) {
  return tool(
    async () => {
      const orders = await listMyOrders();
      return orders.length > 0
        ? JSON.stringify(orders)
        : 'No orders were found for your account.';
    },
    {
      name: 'list_my_orders',
      description: "List the signed-in customer's orders and their shipment status.",
      schema: z.object({}),
    },
  );
}
