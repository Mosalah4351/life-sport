const { verifyAccessToken } = require('../utils/jwt');
const User = require('../models/User');

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.substring(7);

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  const user = await User.findById(decoded.userId).select('_id phone role active');

  if (!user) {
    return res.status(401).json({ error: 'User not found' });
  }

  if (!user.active) {
    return res.status(403).json({ error: 'Account is inactive. Please contact an administrator.' });
  }

  req.user = user;
  next();
});

const optionalAuth = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.substring(7);

  try {
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.userId).select('_id phone role active');
    if (user && user.active) {
      req.user = user;
    }
  } catch (error) {
    // Token invalid — continue without user
  }

  next();
});

module.exports = { authenticate, optionalAuth };