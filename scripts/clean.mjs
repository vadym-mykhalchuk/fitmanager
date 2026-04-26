import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const targets = [
  'dist',
  'coverage',
  '.vitest',
  'server-start.out',
  'server-start.err',
  'server-verify.txt',
];

for (const target of targets) {
  const absolutePath = path.resolve(rootDir, target);
  fs.rmSync(absolutePath, { force: true, recursive: true });
}
