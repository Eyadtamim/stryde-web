const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../utils/jwt');

function readToken(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) return null;
  return token.trim();
}

async function resolveUser(req) {
  const token = readToken(req);
  if (!token) return null;
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw ApiError.unauthorized('Your session expired, please log in again');
  }
  const user = await User.findById(payload.sub);
  if (!user) throw ApiError.unauthorized('Your session expired, please log in again');
  return user;
}

const requireAuth = asyncHandler(async (req, res, next) => {
  req.user = await resolveUser(req);
  if (!req.user) throw ApiError.unauthorized('Log in to continue');
  return next();
});

const optionalAuth = asyncHandler(async (req, res, next) => {
  try {
    req.user = await resolveUser(req);
  } catch {
    req.user = null;
  }
  return next();
});

function requireAdmin(req, res, next) {
  if (!req.user) return next(ApiError.unauthorized('Log in to continue'));
  if (req.user.role !== 'admin') return next(ApiError.forbidden('Admin access required'));
  return next();
}

module.exports = { requireAuth, optionalAuth, requireAdmin };
