import { Table, Column, Model, DataType, PrimaryKey, Default, CreatedAt } from 'sequelize-typescript';
import { v4 as uuidv4 } from 'uuid';
import type { InventoryAgentOrderLine } from '@iwa/agent';

@Table({ tableName: 'simulated_purchase_orders', timestamps: false })
export class SimulatedPurchaseOrder extends Model {
  @PrimaryKey
  @Default(uuidv4)
  @Column(DataType.STRING)
  declare id: string;

  @Column(DataType.STRING)
  declare runId: string;

  @Column(DataType.STRING)
  declare reference: string;

  @Column(DataType.STRING)
  declare supplier: string;

  @Default([])
  @Column(DataType.JSON)
  declare lines: InventoryAgentOrderLine[];

  @Default('submitted')
  @Column(DataType.STRING)
  declare status: 'submitted';

  @CreatedAt
  @Default(DataType.NOW)
  @Column(DataType.DATE)
  declare createdAt: Date;
}
