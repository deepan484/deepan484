import express from 'express';
import expressLayouts from 'express-ejs-layouts';
import session from 'express-session';
import path from 'node:path';
import morgan from 'morgan';
import helmet from 'helmet';
import methodOverride from 'method-override';
import flash from 'connect-flash';
import csrf from 'csurf';
import dotenv from 'dotenv';

import { migrate } from './db/migrate.js';
import { seed } from './db/seed.js';
import { db } from './db/index.js';

dotenv.config();

// Run migrations and seed on startup
migrate();
seed();

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(process.cwd(), 'views'));
app.use(expressLayouts);
app.set('layout', 'layout');

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(express.static(path.join(process.cwd(), 'public')));
app.use(morgan('dev'));
app.use(helmet());

const sessionSecret = process.env.SESSION_SECRET || 'dev_secret_change_me';
app.use(session({
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax' }
}));
app.use(flash());

// CSRF protection
app.use(csrf());

// Expose locals
app.use((req, res, next) => {
  res.locals.csrfToken = req.csrfToken();
  res.locals.currentUser = req.session.user || null;
  res.locals.flash = {
    success: req.flash('success'),
    error: req.flash('error')
  };
  next();
});

// Routes
import authRouter from './routes/auth.js';
import noticeRouter from './routes/notices.js';
import usersRouter from './routes/users.js';

app.use('/', authRouter);
app.use('/notices', noticeRouter);
app.use('/users', usersRouter);

app.get('/', (req, res) => {
  const role = req.session.user?.role;
  let audiences = ['all'];
  if (role === 'student') audiences = ['all', 'students'];
  else if (role === 'staff') audiences = ['all', 'staff'];
  else if (role === 'admin') audiences = ['all', 'staff', 'students'];

  const placeholders = audiences.map(() => '?').join(',');
  const notices = db
    .prepare(
      `SELECT n.*, u.name as author_name
       FROM notices n
       LEFT JOIN users u ON u.id = n.author_id
       WHERE audience IN (${placeholders})
       ORDER BY coalesce(published_at, created_at) DESC
       LIMIT 10`
    )
    .all(...audiences);
  res.render('home', { notices });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
