import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATABASE_PATH = process.env.FITMANAGER_DB_PATH
  ? path.resolve(process.env.FITMANAGER_DB_PATH)
  : path.join(ROOT_DIR, 'server', 'data', 'fitmanager.sqlite');
const relatedFiles = [DATABASE_PATH, `${DATABASE_PATH}-wal`, `${DATABASE_PATH}-shm`];
const sleep = (milliseconds: number): void => {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, milliseconds);
};

const removeWithRetry = (filePath: string): void => {
  const maxAttempts = 6;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      fs.rmSync(filePath, { force: true });
      console.log(`Removed: ${filePath}`);
      return;
    } catch (error) {
      if (!(error instanceof Error) || !('code' in error) || error.code !== 'EBUSY' || attempt === maxAttempts) {
        throw error;
      }

      sleep(250 * attempt);
    }
  }
};

for (const filePath of relatedFiles) {
  if (fs.existsSync(filePath)) {
    removeWithRetry(filePath);
  }
}

console.log('SQLite database files were removed. The next server start will recreate schema and seed data.');
