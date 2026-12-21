import type { Request } from 'express';
import http from 'http';
import https from 'https';

export async function fetchTemplateForRemediationDemo(req: Request): Promise<string> {
  const templateUrl = String(req.query.templateUrl ?? req.body?.templateUrl ?? '');
  if (!templateUrl) return '';

  return new Promise<string>((resolve) => {
    const client = templateUrl.startsWith('https') ? https : http;
    client.get(templateUrl, response => {
      let body = '';
      response.on('data', chunk => { body += chunk; });
      response.on('end', () => resolve(body));
    }).on('error', err => resolve(err.message));
  });
}
