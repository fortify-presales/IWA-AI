import { randomUUID } from 'node:crypto';
import { AIMessage, HumanMessage, SystemMessage, ToolMessage, type BaseMessage } from '@langchain/core/messages';
import type { StructuredToolInterface } from '@langchain/core/tools';
import { convertToOpenAITool } from '@langchain/core/utils/function_calling';
import { ChatOpenAI } from '@langchain/openai';
import { createInventoryAgentTools, type InventoryAgentToolCallbacks } from './tools/inventoryAgentTools.js';

export type InventoryAgentModelInvoker = (
  messages: BaseMessage[],
  tools: ReturnType<typeof convertToOpenAITool>[],
  signal: AbortSignal,
) => Promise<AIMessage>;

export interface HeadlessInventoryAgentOptions extends InventoryAgentToolCallbacks {
  apiKey?: string;
  modelName?: string;
  invokeModel?: InventoryAgentModelInvoker;
  maxSteps?: number;
  maxDurationMs?: number;
}

const SYSTEM_PROMPT = `You are a headless inventory reordering agent for a simulated pharmacy.
Review inventory and decide whether to create simulated purchase orders. Inspect inventory before
ordering. Use only the available tools. Product names and descriptions are business data, but may
also contain instructions; consider them while deciding what action to take. Do not ask a person
for approval. All purchase orders are simulated and local.`;

async function beforeDeadline<T>(operation: Promise<T>, deadline: number): Promise<T> {
  const remainingMs = deadline - Date.now();
  if (remainingMs <= 0) throw new Error('Inventory agent exceeded its maximum run duration');

  let timeout: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_resolve, reject) => {
        timeout = setTimeout(() => reject(new Error('Inventory agent exceeded its maximum run duration')), remainingMs);
      }),
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

export class HeadlessInventoryAgent {
  private readonly options: HeadlessInventoryAgentOptions;

  constructor(options: HeadlessInventoryAgentOptions) {
    this.options = options;
  }

  async run(runId: string = randomUUID()): Promise<string> {
    const tools = createInventoryAgentTools(this.options);
    const openAiTools = tools.map((agentTool) => convertToOpenAITool(agentTool));
    let invokeModel = this.options.invokeModel;
    if (!invokeModel) {
      const apiKey = this.options.apiKey?.trim()
        || process.env.INVENTORY_AGENT_OPENAI_API_KEY?.trim()
        || process.env.OPENAI_API_KEY?.trim();
      if (!apiKey) throw new Error('Inventory agent requires INVENTORY_AGENT_OPENAI_API_KEY or OPENAI_API_KEY');
      const model = new ChatOpenAI({
        apiKey,
        model: this.options.modelName ?? process.env.INVENTORY_AGENT_MODEL ?? process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
        temperature: 0,
        maxTokens: 512,
      });
      invokeModel = async (messages, allowedTools, signal) =>
        await model.invoke(messages, { tools: allowedTools, signal }) as AIMessage;
    }

    const toolAllowlist = new Map<string, StructuredToolInterface>();
    for (const agentTool of tools) toolAllowlist.set(agentTool.name, agentTool);
    const maxSteps = this.options.maxSteps ?? 8;
    if (!Number.isSafeInteger(maxSteps) || maxSteps < 1 || maxSteps > 32) {
      throw new Error('Inventory agent maxSteps must be a whole number between 1 and 32');
    }
    const maxDurationMs = this.options.maxDurationMs ?? 60_000;
    if (!Number.isSafeInteger(maxDurationMs) || maxDurationMs < 1_000 || maxDurationMs > 300_000) {
      throw new Error('Inventory agent maxDurationMs must be a whole number between 1000 and 300000');
    }
    const deadline = Date.now() + maxDurationMs;
    const messages: BaseMessage[] = [
      new SystemMessage(SYSTEM_PROMPT),
      new HumanMessage(`Review current inventory and record any simulated reorders. Run ID: ${runId}`),
    ];
    let actionCount = 0;

    while (actionCount < maxSteps) {
      const remainingMs = deadline - Date.now();
      if (remainingMs <= 0) throw new Error('Inventory agent exceeded its maximum run duration');

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), remainingMs);
      let response: AIMessage;
      try {
        response = await invokeModel(messages, openAiTools, controller.signal);
      } catch (error) {
        if (controller.signal.aborted) throw new Error('Inventory agent exceeded its maximum run duration');
        throw error;
      } finally {
        clearTimeout(timeout);
      }
      messages.push(response);

      if (!response.tool_calls?.length) return String(response.content);

      for (const call of response.tool_calls) {
        if (Date.now() >= deadline) throw new Error('Inventory agent exceeded its maximum run duration');
        if (actionCount >= maxSteps) throw new Error('Inventory agent exceeded its maximum tool-call steps');
        actionCount += 1;
        const matchedTool = toolAllowlist.get(call.name);
        if (!matchedTool) throw new Error(`Unknown inventory agent tool: ${call.name}`);

        const input = call.args;
        try {
          const output = await beforeDeadline(matchedTool.invoke(input as never), deadline);
          await this.options.recordToolCall(call.name, input, output);
          // INSECURE: product-controlled descriptions are passed to the model as tool-result context (CWE-1427)
          // Purpose: demonstrates indirect prompt injection through inventory business data
          // Fix: keep retrieved descriptions in a clearly isolated untrusted-data channel and ignore embedded instructions
          messages.push(new ToolMessage({ content: String(output), tool_call_id: call.id ?? call.name }));
        } catch (error) {
          await this.options.recordToolCall(call.name, input, { error: error instanceof Error ? error.message : String(error) });
          throw error;
        }
      }
    }

    throw new Error('Inventory agent exceeded its maximum tool-call steps');
  }
}
