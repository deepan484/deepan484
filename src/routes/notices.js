import { Router } from 'express';
import { db } from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// List notices (filtered by role)
router.get('/', (req, res) => {
  const role = req.session.user?.role;
  let audiences = ['all'];
  if (role === 'student') audiences = ['all', 'students'];
  else if (role === 'staff') audiences = ['all', 'staff'];
  else if (role === 'admin') audiences = ['all', 'staff', 'students'];
  const placeholders = audiences.map(() => '?').join(',');
  const notices = db
    .prepare(`SELECT n.*, u.name as author_name FROM notices n LEFT JOIN users u ON u.id = n.author_id WHERE audience IN (${placeholders}) ORDER BY coalesce(published_at, created_at) DESC`)
    .all(...audiences);
  res.render('notices/index', { notices });
});

// New notice (staff and admin)
router.get('/new', requireAuth, requireRole('staff', 'admin'), (req, res) => {
  res.render('notices/new');
});

// Create
router.post('/', requireAuth, requireRole('staff', 'admin'), (req, res) => {
  const { title, content, audience, publish } = req.body;
  const published_at = publish ? new Date().toISOString() : null;
  db.prepare(`INSERT INTO notices (title, content, audience, author_id, published_at) VALUES (@title,@content,@audience,@author_id,@published_at)`) 
    .run({ title, content, audience, author_id: req.session.user.id, published_at });
  req.flash('success', 'Notice created');
  res.redirect('/notices');
});

// Show
router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  const notice = db.prepare(`SELECT n.*, u.name as author_name FROM notices n LEFT JOIN users u ON u.id = n.author_id WHERE n.id = ?`).get(id);
  if (!notice) return res.status(404).send('Not found');
  res.render('notices/show', { notice });
});

// Edit (staff/admin who created or admin)
router.get('/:id/edit', requireAuth, requireRole('staff','admin'), (req, res) => {
  const id = Number(req.params.id);
  const notice = db.prepare('SELECT * FROM notices WHERE id = ?').get(id);
  if (!notice) return res.status(404).send('Not found');
  if (req.session.user.role !== 'admin' && notice.author_id !== req.session.user.id) {
    req.flash('error', 'Not authorized');
    return res.redirect('/notices');
  }
  res.render('notices/edit', { notice });
});

// Update
router.put('/:id', requireAuth, requireRole('staff','admin'), (req, res) => {
  const id = Number(req.params.id);
  const { title, content, audience, publish } = req.body;
  const notice = db.prepare('SELECT * FROM notices WHERE id = ?').get(id);
  if (!notice) return res.status(404).send('Not found');
  if (req.session.user.role !== 'admin' && notice.author_id !== req.session.user.id) {
    req.flash('error', 'Not authorized');
    return res.redirect('/notices');
  }
  const published_at = publish ? (notice.published_at || new Date().toISOString()) : notice.published_at;
  db.prepare(`UPDATE notices SET title=@title, content=@content, audience=@audience, published_at=@published_at, updated_at=datetime('now') WHERE id=@id`) 
    .run({ id, title, content, audience, published_at });
  req.flash('success', 'Notice updated');
  res.redirect(`/notices/${id}`);
});

// Delete
router.delete('/:id', requireAuth, requireRole('staff','admin'), (req, res) => {
  const id = Number(req.params.id);
  const notice = db.prepare('SELECT * FROM notices WHERE id = ?').get(id);
  if (!notice) return res.status(404).send('Not found');
  if (req.session.user.role !== 'admin' && notice.author_id !== req.session.user.id) {
    req.flash('error', 'Not authorized');
    return res.redirect('/notices');
  }
  db.prepare('DELETE FROM notices WHERE id = ?').run(id);
  req.flash('success', 'Notice deleted');
  res.redirect('/notices');
});

export default router;
