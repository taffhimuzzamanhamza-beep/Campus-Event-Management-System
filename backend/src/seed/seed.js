import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { ensureAdminUser } from '../utils/bootstrapAdmin.js';

async function seedAdmin() {
  await connectDB();

  const name = env.adminName || 'Hamza';
  const email = env.adminEmail || 'hamza@gmail.com';
  const password = env.adminPassword || 'Hamza@12';

  const result = await ensureAdminUser({ name, email, password });

  if (result?.created) {
    console.log(`Admin account created successfully: ${result.user.email}`);
  } else {
    console.log(`Admin account already exists: ${result.user.email}`);
  }

  await mongoose.disconnect();
}

seedAdmin().catch((err) => {
  console.error('Admin seed failed:', err);
  process.exit(1);
});
