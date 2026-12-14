import { Table, Column, Model, DataType, PrimaryKey, Default, CreatedAt } from 'sequelize-typescript';
import { v4 as uuidv4 } from 'uuid';

export type InventoryAgentRunStatus = 'queued' | 'running' | 'completed' | 'failed';

export interface InventoryAgentToolCall {
  tool: string;
  input: unknown;
  output: unknown;
  createdAt: string;
}

export interface InventoryAgentRunError {
  message: string;
  createdAt: string;
}

@Table({ tableName: 'inventory_agent_runs', timestamps: false })
export class InventoryAgentRun extends Model {
  @PrimaryKey
  @Default(uuidv4)
  @Column(DataType.STRING)
  declare id: string;

  @Default('queued')
  @Column(DataType.STRING)
  declare status: InventoryAgentRunStatus;

  @Default(0)
  @Column(DataType.INTEGER)
  declare attempts: number;

  @Column(DataType.TEXT)
  declare summary: string | null;

  @Column(DataType.TEXT)
  declare error: string | null;

  @Default([])
  @Column(DataType.JSON)
  declare errors: InventoryAgentRunError[];

  @Default([])
  @Column(DataType.JSON)
  declare toolCalls: InventoryAgentToolCall[];

  @Column(DataType.DATE)
  declare startedAt: Date | null;

  @Column(DataType.DATE)
  declare finishedAt: Date | null;

  @CreatedAt
  @Default(DataType.NOW)
  @Column(DataType.DATE)
  declare createdAt: Date;
}
