# Department Notice Board System

A simple Express + SQLite app implementing role-based access (admin, staff, student) and full CRUD for notices and user management.

## Features
- Admin, Staff, Student roles
- Login/Logout with sessions
- Notices CRUD (create/publish/edit/delete)
- Audience filtering by role
- Admin Users management (create/edit/delete)

## Tech
- Node.js, Express, EJS
- better-sqlite3 (embedded SQLite)
- express-session, bcryptjs, helmet, csurf, connect-flash

## Getting started

1. Install dependencies
```bash
npm install
```

2. Run migrations and seed admin
```bash
npm run migrate
npm run seed
```

3. Start the dev server
```bash
npm run dev
```

4. Login as admin
- Email: `admin@noticeboard.local`
- Password: `admin123`

## Environment
Create a `.env` file to override defaults:
```
SESSION_SECRET=your_secret_here
PORT=3000
```

## Project Structure
```
src/
  server.js
  db/
    index.js
    migrate.js
    seed.js
  routes/
    auth.js
    notices.js
    users.js
  middleware/
    auth.js
views/
  layout.ejs
  home.ejs
  auth/
  notices/
  users/
public/
  styles.css
```
