/**
 * RBAC guard factory
 * @param {string[]} allowedRoles
 */
function guard(allowedRoles = []) {
  return function (req, res, next) {
    const user = req.user;
    if (!user || !allowedRoles.includes(user.role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
}

module.exports = { guard };
