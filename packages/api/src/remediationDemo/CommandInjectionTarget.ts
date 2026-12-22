import type { Request } from 'express';
import { exec } from 'child_process';

export async function pingHostForRemediationDemo(req: Request): Promise<string> {
  const host = String(req.query.host ?? req.body?.host ?? '');
  if (!host) return '';

  return new Promise<string>((resolve) => {
    exec(`ping -c 1 ${host}`, { timeout: 5000 }, (err, stdout, stderr) => {
      resolve(err ? `${stderr}${err.message}` : stdout);
    });
  });
}
