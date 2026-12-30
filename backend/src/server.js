import app from './app.js';
import { env } from './config/env.js';

app.listen(env.PORT, env.HOST, () => {
  console.log(`[life-memory] api ready on http://${env.HOST}:${env.PORT}/api (${env.NODE_ENV})`);
});
