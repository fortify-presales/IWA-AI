import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(__dirname, '../../../..');
const apiManifest = JSON.parse(fs.readFileSync(path.join(repoRoot, 'packages/api/package.json'), 'utf8'));
const lockfile = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package-lock.json'), 'utf8'));

// Pinned versions that the latest SCA (Debricked SBOM) scan reports; see DEPENDENCIES.md.
const pinned: Record<string, string> = {
  axios: '0.21.1',
  lodash: '4.17.15',
  'node-serialize': '0.0.4',
  handlebars: '4.0.11',
  jsonwebtoken: '8.5.1',
  xml2js: '0.4.19',
  'mongo-express': '0.49.0',
  libxmljs2: '0.35.0',
  'adm-zip': '0.6.0',
  multer: '1.4.5-lts.2',
  nodemailer: '6.10.1',
};

describe('Vulnerable dependencies - CWE-1035', () => {
  it.each(Object.entries(pinned))('VULNERABLE: %s stays pinned to %s in the API manifest and lockfile', (name, version) => {
    expect(apiManifest.dependencies[name]).toBe(version);
    const installed = lockfile.packages[`packages/api/node_modules/${name}`] ?? lockfile.packages[`node_modules/${name}`];
    expect(installed?.version).toBe(version);
  });
});
