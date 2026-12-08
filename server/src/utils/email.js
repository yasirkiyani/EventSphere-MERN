const nodemailer = require('nodemailer');
const config = require('../config');

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
const BREVO_TIMEOUT_MS = 10000;

let transporter = null;
if (config.smtp.host && config.smtp.user) {
  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.port === 465,
    auth: { user: config.smtp.user, pass: config.smtp.pass },
  });
}

// Brevo HTTP API — used when BREVO_API_KEY is set. Works on hosts that block
// outbound SMTP ports (e.g. Render free tier).
const sendViaBrevo = async ({ to, subject, html }) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), BREVO_TIMEOUT_MS);
  try {
    const res = await fetch(BREVO_API_URL, {
      method: 'POST',
      headers: {
        'api-key': config.brevo.apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: config.brevo.fromName, email: config.brevo.fromEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Brevo API responded ${res.status}: ${detail.slice(0, 200)}`);
    }
    return { delivered: true, via: 'brevo' };
  } finally {
    clearTimeout(timer);
  }
};

// Sends via Brevo when BREVO_API_KEY is set, otherwise via SMTP when SMTP_* is
// configured, otherwise logs to the console (local dev fallback).
// Never throws: failures are logged server-side so callers like forgot-password
// can respond generically without leaking details or hanging.
const sendEmail = async ({ to, subject, html }) => {
  try {
    if (config.brevo.apiKey) {
      return await sendViaBrevo({ to, subject, html });
    }
    if (transporter) {
      return await transporter.sendMail({ from: config.smtp.from, to, subject, html });
    }
    console.log(`[MAIL:DEV] To: ${to} | Subject: ${subject}`);
    console.log(`[MAIL:DEV] ${html}`);
    return { delivered: false, dev: true };
  } catch (err) {
    console.error(`[MAIL:ERROR] Failed to send email to ${to}:`, err.message);
    return { delivered: false, error: true };
  }
};

module.exports = sendEmail;
