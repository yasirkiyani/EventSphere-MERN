const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const config = require('../config');

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });

const generateOtp = () =>
  crypto.randomInt(0, 1000000).toString().padStart(6, '0');

const hashOtp = (otp) =>
  crypto.createHash('sha256').update(`${otp}:${config.jwtSecret}`).digest('hex');

module.exports = { signToken, generateOtp, hashOtp };
