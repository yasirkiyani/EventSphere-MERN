const AppError = require('../utils/AppError');
const { signToken, generateOtp, hashOtp } = require('../utils/token');
const userRepo = require('../repositories/userRepository');
const sendEmail = require('../utils/email');
const activityRepo = require('../repositories/activityRepository');

const PUBLIC_ROLES = ['attendee', 'exhibitor']; // admin can never self-register
const OTP_TTL_MS = 2 * 60 * 1000; // 2 minutes

const register = async ({ name, email, password, role = 'attendee', phone }) => {
  if (!PUBLIC_ROLES.includes(role)) role = 'attendee'; // silently downgrade admin attempts
  const exists = await userRepo.findByEmail(email);
  if (exists) throw new AppError('Email is already registered', 409);
  const user = await userRepo.create({ name, email, password, role, phone });
  await activityRepo.log({ actor: user._id, action: 'user.registered', entity: 'User', entityId: user._id, meta: { role: user.role } });
  const token = signToken(user);
  return { user, token };
};

const MAX_FAILED_LOGINS = 5;
const LOGIN_LOCK_MINUTES = 15;

const login = async ({ email, password }) => {
  const user = await userRepo.findByEmail(email);
  if (user?.lockedUntil && user.lockedUntil > new Date()) {
    throw new AppError('Too many failed login attempts. Please try again later.', 429);
  }
  if (!user || !(await user.matchPassword(password))) {
    if (user) await userRepo.recordFailedLogin(user._id, { maxAttempts: MAX_FAILED_LOGINS, lockMinutes: LOGIN_LOCK_MINUTES });
    throw new AppError('Invalid credentials', 401);
  }
  if (!user.isActive) throw new AppError('Account is disabled', 403);
  if (user.failedLoginAttempts || user.lockedUntil) await userRepo.clearFailedLogins(user._id);
  return { user, token: signToken(user) };
};

const forgotPassword = async (email) => {
  const user = await userRepo.findByEmail(email);
  if (!user) {
    // Do not reveal whether the email exists; return a plausible expiry so the
    // response shape is identical for existing and non-existing accounts.
    return { expiresAt: Date.now() + OTP_TTL_MS };
  }
  const otp = generateOtp();
  const hashed = hashOtp(otp);
  const expires = new Date(Date.now() + OTP_TTL_MS);
  await userRepo.updateById(user._id, { resetPasswordOtp: hashed, resetPasswordOtpExpires: expires });
  await sendEmail({
    to: user.email,
    subject: 'EventSphere - Password Reset OTP',
    html: `<p>Hi ${user.name},</p><p>Your password reset OTP is: <strong>${otp}</strong></p><p>This code is valid for 2 minutes. If you did not request a password reset, please ignore this email.</p>`,
  });
  return { expiresAt: expires.getTime() };
};

const resetPassword = async ({ email, otp, password }) => {
  const user = await userRepo.findByEmailForReset(email);
  if (!user || !user.resetPasswordOtp || !user.resetPasswordOtpExpires) {
    throw new AppError('Invalid or expired OTP', 400);
  }
  if (user.resetPasswordOtpExpires < new Date()) {
    throw new AppError('OTP has expired', 400);
  }
  const hashed = hashOtp(otp);
  if (hashed !== user.resetPasswordOtp) {
    throw new AppError('Invalid OTP', 400);
  }
  await userRepo.updateById(user._id, {
    password,
    resetPasswordOtp: null,
    resetPasswordOtpExpires: null,
    failedLoginAttempts: 0,
    lockedUntil: null,
  });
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
