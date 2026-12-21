import type { Request } from 'express';
import { QueryTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

type DemoUserRow = {
  id: string;
  username: string;
  email: string;
};

export async function lookupUserForRemediationDemo(req: Request): Promise<DemoUserRow[]> {
  const username = String(req.query.username ?? req.body?.username ?? '');
  const sql = `SELECT id, username, email FROM users WHERE username = :username`;

  return sequelize.query(sql, {
    type: QueryTypes.SELECT,
    replacements: { username },
  }) as Promise<DemoUserRow[]>;
}
