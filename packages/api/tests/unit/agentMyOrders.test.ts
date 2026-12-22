import express from 'express';
import request from 'supertest';
import { AIMessage } from '@langchain/core/messages';
import { ChatOpenAI } from '@langchain/openai';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { agentRouter } from '../../src/api/v3/agent.js';
import { orderRepository } from '../../src/repositories/OrderRepository.js';

describe('agent my orders tool', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("scopes the order list to the authenticated session user's ID", async () => {
    const findByUser = vi.spyOn(orderRepository, 'findByUser').mockResolvedValue([{
      orderNum: 'ORD-002',
      shipped: false,
      orderDate: new Date('2026-12-22T00:00:00Z'),
      amount: 29.97,
    }] as never);
    vi.spyOn(ChatOpenAI.prototype, 'invoke')
      .mockResolvedValueOnce(new AIMessage({
        content: '',
        tool_calls: [{ name: 'list_my_orders', args: {}, id: 'call-1' }],
      }))
      .mockResolvedValueOnce(new AIMessage({ content: 'ORD-002 is unshipped.', tool_calls: [] }));

    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
      req.user = { id: 'session-user' } as Express.User;
      req.isAuthenticated = () => true;
      next();
    });
    app.use('/api/v3/agent', agentRouter);

    const response = await request(app)
      .post('/api/v3/agent/chat')
      .set('X-OpenAI-API-Key', 'sk-test')
      .send({ message: 'what is the status of my orders' });

    expect(response.status).toBe(200);
    expect(findByUser).toHaveBeenCalledWith('session-user');
    expect(response.body.data.toolCalls[0]).toMatchObject({
      tool: 'list_my_orders',
      input: '{}',
      output: expect.stringContaining('"status":"Unshipped"'),
      denied: false,
    });
  });
});
