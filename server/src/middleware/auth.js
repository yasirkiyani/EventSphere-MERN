const jwt = require('jsonwebtoken');
const config = require('../config');
const AppError = require('../utils/AppError');
const userRepo = require('../repositories/userRepository');

// Accepts token from Authorization header or httpOnly cookie.
const extractToken = (req) => {
  if (req.headers.authorization?.startsWith('Bearer ')) return req.headers.authorization.split(' ')[1];
  if (req.cookies?.token) return req.cookies.token;
  return null;
};

const protect = async (req, res, next) => {
  try {
    const token = extractToken(req);
    if (!token) throw new AppError('Not authorized, no token', 401);
    const decoded = jwt.verify(token, config.jwtSecret);
    const user = await userRepo.findById(decoded.id);
    if (!user || !user.isActive) throw new AppError('User not found or inactive', 401);
    req.user = user;
    next();
  } catch (err) {
    next(err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError' ? new AppError('Session expired or invalid', 401) : err);
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return next(new AppError('Not authorized', 401));
  if (!roles.includes(req.user.role)) return next(new AppError('Forbidden: insufficient role', 403));
  next();
};

module.exports = { protect, authorize, extractToken };
