import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/index.js';

const router = Router();

router.get('/login', (req, res) => {
  res.render('auth/login');
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) {
    req.flash('error', 'Invalid credentials');
    return res.redirect('/login');
  }
  const ok = bcrypt.compareSync(password, user.password_hash);
  if (!ok) {
    req.flash('error', 'Invalid credentials');
    return res.redirect('/login');
  }
  req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  req.flash('success', 'Welcome!');
  res.redirect('/');
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

export default router;
