export function requireAuth(req, res, next) {
  if (!req.session.user) {
    req.flash('error', 'Please log in.');
    return res.redirect('/login');
  }
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    const user = req.session.user;
    if (!user || !roles.includes(user.role)) {
      req.flash('error', 'Not authorized');
      return res.redirect('/');
    }
    next();
  };
}
