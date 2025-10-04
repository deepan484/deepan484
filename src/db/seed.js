import { db } from './index.js';
import bcrypt from 'bcryptjs';

export function seed() {
  const adminEmail = 'admin@noticeboard.local';
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
  if (existing) return;

  const passwordHash = bcrypt.hashSync('admin123', 10);
  db.prepare(`INSERT INTO users (name, email, password_hash, role) VALUES (@name,@email,@password_hash,@role)`) 
    .run({ name: 'Administrator', email: adminEmail, password_hash: passwordHash, role: 'admin' });
}

if (process.env.CLI_SEED === '1') {
  seed();
}
