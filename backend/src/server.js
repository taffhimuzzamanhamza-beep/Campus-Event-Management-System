import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { ensureAdminUser } from './utils/bootstrapAdmin.js';

async function start() {
  try {
    await connectDB();

    if (env.adminEmail && env.adminPassword) {
      const result = await ensureAdminUser({
        name: env.adminName,
        email: env.adminEmail,
        password: env.adminPassword,
      });
      if (result?.created) {
        console.log(`Initial admin account created: ${result.user.email}`);
      } else if (result?.user) {
        console.log(`Admin account ready: ${result.user.email}`);
      }
    }

    app.listen(env.port, '0.0.0.0', () => {
      console.log(`Server running in ${env.nodeEnv} mode on port ${env.port}`);
      console.log(`Allowed CORS origins: ${env.clientUrls.join(', ')}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
