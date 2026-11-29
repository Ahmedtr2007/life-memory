import app from './app.js';
import { env } from './config/env.js';

app.listen(env.PORT, () => {
  console.log(`[life-memory] api ready on http://localhost:${env.PORT}/api (${env.NODE_ENV})`);
});
