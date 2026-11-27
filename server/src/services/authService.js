const AppError = require('../utils/AppError');
const config = require('../config');
const { signToken, generateResetToken, hashResetToken } = require('../utils/token');
const userRepo = require('../repositories/userRepository');
const sendEmail = require('../utils/email');
const activityRepo = require('../repositories/activityRepository');
const { asyncHandler } = require('../utils/helpers');

const PUBLIC_ROLES = ['attendee', 'exhibitor']; // admin can never self-register

const register = async ({ name, email, password, role = 'attendee', phone }) => {
  if (!PUBLIC_ROLES.includes(role)) role = 'attendee'; // silently downgrade admin attempts
  const exists = await userRepo.findByEmail(email);
  if (exists) throw new AppError('Email is already registered', 409);
  const user = await userRepo.create({ name, email, password, role, phone });
  await activityRepo.log({ actor: user._id, action: 'user.registered', entity: 'User', entityId: user._id, meta: { role: user.role } });
  const token = signToken(user);
  return { user, token };
};

const login = async ({ email, password }) => {
  const user = await userRepo.findByEmail(email);
  if (!user || !(await user.matchPassword(password))) throw new AppError('Invalid credentials', 401);
  if (!user.isActive) throw new AppError('Account is disabled', 403);
  return { user, token: signToken(user) };
};

const forgotPassword = async (email) => {
  const user = await userRepo.findByEmail(email);
  if (!user) return; // do not reveal whether email exists
  const { raw, hashed } = generateResetToken();
  const expires = new Date(Date.now() + 60 * 60 * 1000);
  await userRepo.updateById(user._id, { resetPasswordToken: hashed, resetPasswordExpires: expires });
  const link = `${config.clientUrl}/reset-password?token=${raw}`;
  await sendEmail({
    to: user.email,
    subject: 'EventSphere - Password Reset',
    html: `<p>Hi ${user.name},</p><p>Click to reset your password (valid 1 hour):</p><p><a href="${link}">${link}</a></p>`,
  });
};

const resetPassword = async ({ token, password }) => {
  const hashed = hashResetToken(token);
  const user = await userRepo.findByResetToken(hashed);
  if (!user) throw new AppError('Invalid or expired reset token', 400);
  await userRepo.updateById(user._id, { password, resetPasswordToken: null, resetPasswordExpires: null });
};

const getProfile = async (userId) => {
  const user = await userRepo.findById(userId);
  if (!user) throw new AppError('User not found', 404);
  return user;
};

const updateProfile = async (userId, data) => {
  const allowed = {};
  ['name', 'phone', 'avatar'].forEach((k) => { if (data[k] !== undefined) allowed[k] = data[k]; });
  return userRepo.updateById(userId, allowed);
};

module.exports = { register, login, forgotPassword, resetPassword, getProfile, updateProfile, PUBLIC_ROLES };
