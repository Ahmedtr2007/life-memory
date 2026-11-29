import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import routes from './routes/index.js';

const app = express();

app.disable('x-powered-by');
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json({ limit: '1mb' }));

// All API routes live under /api so the frontend can use one Axios baseURL.
app.use('/api', routes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(error.status ?? 500).json({ error: error.message ?? 'Internal server error' });
});

export default app;
