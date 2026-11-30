import env from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';

export async function ensureAdminSeed() {
  const { name, email, password, phone } = env.seedAdmin;
  const normalizedEmail = email.toLowerCase();

  let admin = await User.findOne({ email: normalizedEmail });
  if (!admin) {
    const passwordHash = await User.hashPassword(password);
    admin = await User.create({
      name,
      email: normalizedEmail,
      passwordHash,
      phone,
      role: 'admin',
      isActive: true,
    });
    console.log(`Seeded admin user: ${normalizedEmail} / ${password}`);
  } else {
    console.log(`Admin already exists: ${normalizedEmail}`);
  }
  return admin;
}

if (process.argv[1] && process.argv[1].endsWith('seedAdmin.js')) {
  connectDB()
    .then(() => ensureAdminSeed())
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Failed to seed admin:', err);
      process.exit(1);
    });
}
