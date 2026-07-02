const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;
let emailInitWarning = null;

if (env.emailEnabled) {
  if (!env.emailHost || !env.emailUser || !env.emailPassword) {
    emailInitWarning = 'Email enabled but SMTP credentials incomplete';
    console.warn(`[WARNING] Email is enabled (EMAIL_ENABLED=true), but SMTP parameters (EMAIL_HOST, EMAIL_USER, EMAIL_PASSWORD) are missing. Email sending will be disabled.`);
  } else {
    try {
      transporter = nodemailer.createTransport({
        host: env.emailHost,
        port: env.emailPort,
        secure: env.emailPort === 465, // standard secure port check
        auth: {
          user: env.emailUser,
          pass: env.emailPassword,
        },
      });
      console.log(`[INFO] Nodemailer SMTP Transporter initialized successfully (Host: ${env.emailHost}:${env.emailPort}).`);
    } catch (err) {
      emailInitWarning = `Failed to create Nodemailer SMTP Transporter: ${err.message}`;
      console.warn(`[WARNING] ${emailInitWarning}`);
    }
  }
}

/**
 * Sends a notification email.
 * Bypasses SMTP connection if email is disabled, and catches runtime SMTP errors gracefully.
 *
 * @param {Object} params
 * @param {string} params.to - Recipient email address
 * @param {string} params.subject - Email subject
 * @param {string} params.text - Plain text email content
 * @returns {Promise<Object>} { sent: boolean, reason?: string, messageId?: string }
 */
async function sendNotificationEmail({ to, subject, text }) {
  if (!env.emailEnabled) {
    return { sent: false, reason: 'Email disabled via EMAIL_ENABLED env var' };
  }

  if (emailInitWarning) {
    return { sent: false, reason: emailInitWarning };
  }

  if (!transporter) {
    return { sent: false, reason: 'Nodemailer transporter was not initialized' };
  }

  try {
    const info = await transporter.sendMail({
      from: env.emailFrom,
      to,
      subject,
      text,
    });
    console.log(`[INFO] Notification email sent successfully to ${to}. MessageId: ${info.messageId}`);
    return { sent: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[ERROR] sendNotificationEmail failed: ${error.message}`);
    return { sent: false, reason: error.message };
  }
}

module.exports = {
  sendNotificationEmail,
};
