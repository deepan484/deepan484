import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// Admin: list users
router.get('/', requireAuth, requireRole('admin'), (req, res) => {
  const users = db.prepare('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC').all();
  res.render('users/index', { users });
});

// Admin: new user
router.get('/new', requireAuth, requireRole('admin'), (req, res) => {
  res.render('users/new');
});

router.post('/', requireAuth, requireRole('admin'), (req, res) => {
  const { name, email, password, role } = req.body;
  const password_hash = bcrypt.hashSync(password, 10);
  try {
    db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?,?,?,?)').run(name, email, password_hash, role);
    req.flash('success', 'User created');
  } catch (e) {
    req.flash('error', 'Email already exists');
  }
  res.redirect('/users');
});

// Admin: edit user
router.get('/:id/edit', requireAuth, requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  const user = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(id);
  if (!user) return res.status(404).send('Not found');
  res.render('users/edit', { user });
});

router.put('/:id', requireAuth, requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  const { name, email, role, password } = req.body;
  const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
  if (!existing) return res.status(404).send('Not found');
  if (password) {
    const password_hash = bcrypt.hashSync(password, 10);
    db.prepare('UPDATE users SET name=?, email=?, role=?, password_hash=?, updated_at=datetime(\'now\') WHERE id = ?').run(name, email, role, password_hash, id);
  } else {
    db.prepare('UPDATE users SET name=?, email=?, role=?, updated_at=datetime(\'now\') WHERE id = ?').run(name, email, role, id);
  }
  req.flash('success', 'User updated');
  res.redirect('/users');
});

router.delete('/:id', requireAuth, requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  req.flash('success', 'User deleted');
  res.redirect('/users');
});

export default router;
