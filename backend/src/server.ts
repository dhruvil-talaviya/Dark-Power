import { createApp } from './app';
import { connectDatabase } from './config/database';
import { env } from './config/env';
import { ensureDefaultSeed } from './scripts/seed';

async function bootstrap() {
  process.env.TZ = 'Asia/Kolkata';
  await connectDatabase();
  await ensureDefaultSeed();

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[Maison Tamra API] Running on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  // Render proxy keep-alive alignment to avoid premature upstream 502/connection resets
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  server.requestTimeout = 30_000;
}

bootstrap().catch((err) => {
  console.error('[Maison Tamra API] Fatal startup error:', err);
  process.exit(1);
});
