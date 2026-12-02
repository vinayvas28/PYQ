import express from 'express';
import cors from 'cors';
import { ZodError } from 'zod';
import { api } from './routes/api.js';
import { admin } from './routes/admin.js';

export const app = express();
app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use('/api', api);
app.use('/api/admin', admin);
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof ZodError) return void res.status(400).json({ errors: err.issues.map(i => `${i.path.join('.')}: ${i.message}`) });
  console.error(err);
  res.status(500).json({ errors: [err instanceof Error ? err.message : 'server error'] });
});
