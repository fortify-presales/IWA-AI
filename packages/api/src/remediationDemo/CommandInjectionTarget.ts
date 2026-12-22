
import type { Request } from 'express';
import { execFile } from 'child_process';

const VALID_HOST_PATTERN = /^[a-zA-Z0-9.\-]{1,253}$/;

export async function pingHostForRemediationDemo(req: Request): Promise<string> {
  const host = String(req.query.host ?? req.body?.host ?? '');
  if (!host) return '';

  if (!VALID_HOST_PATTERN.test(host)) {
    return 'Invalid host';
  }

  return new Promise<string>((resolve) => {
    execFile('ping', ['-c', '1', host], { timeout: 5000 }, (err, stdout, stderr) => {
      resolve(err ? `${stderr}${err.message}` : stdout);
    });
  });
}
