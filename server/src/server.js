const app = require('./app');
const env = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/db');

async function start() {
  await connectDatabase();
  console.log(`[db] connected to ${env.mongoUri}`);

  const server = app.listen(env.port, () => {
    console.log(`[api] listening on ${env.publicUrl} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    console.log(`[api] ${signal} received, shutting down`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((error) => {
  console.error('[api] failed to start', error);
  process.exit(1);
});
