const authService = require('../services/authService');
const { asyncHandler, sendSuccess } = require('../utils/helpers');
const config = require('../config');

const setAuthCookie = (res, token) => {
  const isProd = config.env === 'production';
  res.cookie('token', token, {
    httpOnly: true,
    // Cross-site (Vercel -> Render) requires SameSite=None + Secure in production.
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

exports.register = asyncHandler(async (req, res) => {
  const { user, token } = await authService.register(req.body);
  setAuthCookie(res, token);
  sendSuccess(res, { user, token }, 'Registration successful', 201);
});

exports.login = asyncHandler(async (req, res) => {
  const { user, token } = await authService.login(req.body);
  setAuthCookie(res, token);
  sendSuccess(res, { user, token }, 'Login successful');
});

exports.logout = asyncHandler(async (_req, res) => {
  res.clearCookie('token');
  sendSuccess(res, null, 'Logged out');
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body.email);
  sendSuccess(res, result, 'If the email exists, an OTP has been sent');
});

exports.resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body);
  sendSuccess(res, null, 'Password reset successful');
});

exports.getMe = asyncHandler(async (req, res) => {
  const user = await authService.getProfile(req.user._id);
  sendSuccess(res, user);
});

exports.updateMe = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user._id, req.body);
  sendSuccess(res, user, 'Profile updated');
});
