const User = require('../models/User');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/jwt');
const { toUserJSON } = require('../utils/serialize');
const { issueCode, consumeCode } = require('../utils/resetCodeStore');

const session = (user) => ({ token: signToken(user), user: toUserJSON(user) });

const register = asyncHandler(async (req, res) => {
  const { firstName, lastName, password } = req.body;
  const email = String(req.body.email).trim().toLowerCase();

  const existing = await User.findOne({ email });
  if (existing) {
    throw ApiError.conflict(
      existing.provider === 'google'
        ? 'An account with this email already exists - continue with Google instead.'
        : 'An account with this email already exists.',
    );
  }

  const user = await User.create({ firstName, lastName, email, password, role: 'customer' });
  res.status(201).json(session(user));
});

const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email).trim().toLowerCase();
  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(req.body.password))) {
    throw ApiError.unauthorized('Incorrect email or password.');
  }
  if (user.provider === 'google' && !user.password) {
    throw ApiError.unauthorized('This account uses Google sign-in - continue with Google.');
  }

  user.lastLoginAt = new Date();
  await user.save();
  res.json(session(user));
});

const me = asyncHandler(async (req, res) => {
  res.json({ user: toUserJSON(req.user) });
});

const updateMe = asyncHandler(async (req, res) => {
  const editable = ['firstName', 'lastName', 'phone', 'dob', 'country'];
  for (const field of editable) {
    if (req.body[field] !== undefined) req.user[field] = req.body[field];
  }
  await req.user.save();
  res.json({ user: toUserJSON(req.user) });
});

async function upsertGoogleUser({ googleId, email, firstName, lastName }) {
  const normalized = String(email).trim().toLowerCase();
  const existing = await User.findOne({ email: normalized });

  if (existing) {
    if (!existing.googleId) existing.googleId = googleId;
    if (!existing.firstName) existing.firstName = firstName || 'Friend';
    if (!existing.lastName) existing.lastName = lastName || '';
    existing.lastLoginAt = new Date();
    await existing.save();
    return existing;
  }

  return User.create({
    firstName: firstName || 'Friend',
    lastName: lastName || '',
    email: normalized,
    role: 'customer',
    provider: 'google',
    googleId,
    lastLoginAt: new Date(),
  });
}

const googleSignIn = asyncHandler(async (req, res) => {
  const { accessToken } = req.body;
  const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) throw ApiError.unauthorized('Google sign-in could not be verified');
  const profile = await response.json();
  if (!profile.email) throw ApiError.unauthorized('That Google account has no email address');

  const user = await upsertGoogleUser({
    googleId: profile.sub || profile.email,
    email: profile.email,
    firstName: profile.given_name,
    lastName: profile.family_name,
  });

  res.json(session(user));
});

const googleDemoSignIn = asyncHandler(async (req, res) => {
  if (!env.allowDemoGoogle) throw ApiError.forbidden('Demo Google sign-in is disabled');

  const { email, firstName, lastName } = req.body;
  const user = await upsertGoogleUser({
    googleId: `demo:${String(email).toLowerCase()}`,
    email,
    firstName,
    lastName,
  });

  res.json(session(user));
});

const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email).trim().toLowerCase();
  const user = await User.findOne({ email });
  const payload = { ok: true, message: 'If that email has an account, a reset code is on its way.' };

  if (user) {
    const code = issueCode(email);
    if (!env.isProduction) console.log(`[auth] password reset code for ${email}: ${code}`);
    if (env.exposeResetCodes) payload.devCode = code;
  }

  res.status(202).json(payload);
});

const resetPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email).trim().toLowerCase();
  if (!consumeCode(email, req.body.code)) {
    throw ApiError.badRequest('That reset code is invalid or has expired');
  }

  const user = await User.findOne({ email }).select('+password');
  if (!user) throw ApiError.notFound('We could not find an account with that email.');

  user.password = req.body.password;
  user.provider = 'local';
  await user.save();

  res.json(session(user));
});

module.exports = {
  register,
  login,
  me,
  updateMe,
  googleSignIn,
  googleDemoSignIn,
  forgotPassword,
  resetPassword,
};
