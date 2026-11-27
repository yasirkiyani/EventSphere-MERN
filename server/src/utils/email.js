const nodemailer = require('nodemailer');
const config = require('../config');

let transporter = null;
if (config.smtp.host && config.smtp.user) {
  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.port === 465,
    auth: { user: config.smtp.user, pass: config.smtp.pass },
  });
}

// In development without SMTP, logs the email instead of sending it.
const sendEmail = async ({ to, subject, html }) => {
  if (!transporter) {
    console.log(`[MAIL:DEV] To: ${to} | Subject: ${subject}`);
    console.log(`[MAIL:DEV] ${html}`);
    return { delivered: false, dev: true };
  }
  return transporter.sendMail({ from: config.smtp.from, to, subject, html });
};

module.exports = sendEmail;
