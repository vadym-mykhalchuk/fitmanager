import 'dotenv/config';
import { createApp } from './app.js';
import { getDatabasePath } from './db.js';

const PORT = Number(process.env.PORT ?? 3001);
const app = createApp();

app.listen(PORT, () => {
  console.log(`FitManager API is running on http://localhost:${PORT}`);
  console.log(`SQLite database: ${getDatabasePath()}`);
});
