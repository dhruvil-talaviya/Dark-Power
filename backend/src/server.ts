import { createApp } from './app';
import { connectDatabase } from './config/database';
import { env } from './config/env';
import { ensureDefaultSeed } from './scripts/seed';

async function bootstrap() {
  process.env.TZ = 'Asia/Kolkata';
  await connectDatabase();
  await ensureDefaultSeed();

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`[Maison Tamra API] Running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

bootstrap().catch((err) => {
  console.error('[Maison Tamra API] Fatal startup error:', err);
  process.exit(1);
});
