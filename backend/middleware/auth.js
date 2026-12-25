const jwt = require('jsonwebtoken');
const BlacklistedToken = require('../models/BlacklistedToken');
const User = require('../models/User');

const parseBearerToken = (header) => {
  if (typeof header !== 'string') return '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
};

const auth = async (req, res, next) => {
  try {
    const token = parseBearerToken(req.header('Authorization'));

    if (!token) {
      return res.status(401).json({ message: 'No authentication token, access denied' });
    }

    const verified = jwt.verify(token, process.env.JWT_SECRET);
    const [isBlacklisted, user] = await Promise.all([
      BlacklistedToken.findOne({ token }),
      User.findById(verified.id).select('+sessionVersion')
    ]);
    if (isBlacklisted) {
      return res.status(401).json({ message: 'Token has been revoked. Please log in again.' });
    }

    const tokenSessionVersion = Number.isInteger(verified.sessionVersion) ? verified.sessionVersion : 0;
    const currentSessionVersion = user?.sessionVersion || 0;
    if (!user || tokenSessionVersion !== currentSessionVersion) {
      return res.status(401).json({ message: 'Session is no longer valid. Please log in again.' });
    }

    req.user = Object.freeze({ id: String(user._id), role: user.role });
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid or expired token, access denied' });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ message: 'Access denied. Admin only.' });
  }
};

module.exports = { auth, adminOnly, parseBearerToken };
