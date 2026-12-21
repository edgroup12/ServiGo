const jwt = require('jsonwebtoken');
const BlacklistedToken = require('../models/BlacklistedToken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({ message: 'No authentication token, access denied' });
    }

    // Check if token is blacklisted
    const isBlacklisted = await BlacklistedToken.findOne({ token });
    if (isBlacklisted) {
      return res.status(401).json({ message: 'Token has been revoked. Please log in again.' });
    }

    const verified = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(verified.id).select('+sessionVersion');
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

module.exports = { auth, adminOnly };
