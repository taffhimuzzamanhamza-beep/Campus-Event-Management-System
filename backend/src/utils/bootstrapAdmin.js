import User from '../models/User.js';

export async function ensureAdminUser({ name, email, password }) {
  if (!email || !password) return null;

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    let changed = false;
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      changed = true;
    }
    if (!existing.isActive) {
      existing.isActive = true;
      changed = true;
    }
    if (changed) await existing.save();
    return { user: existing, created: false };
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name: (name || 'Hamza').trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'admin',
    department: 'Administration',
    avatarColor: '#059669',
    isActive: true,
  });

  return { user, created: true };
}
