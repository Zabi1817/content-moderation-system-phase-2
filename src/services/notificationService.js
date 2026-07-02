const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendNotificationEmail } = require('./emailService');

/**
 * Creates and saves a notification document. If email is enabled, attempts to deliver an email.
 *
 * @param {Object} params
 * @param {string|Object} params.recipient - User ID or User document of the notification recipient
 * @param {string} params.type - Enum type of the notification
 * @param {string} params.title - Title of the notification
 * @param {string} params.message - Detailed notification message
 * @param {string} [params.relatedContent] - ID of the related SubmittedContent
 * @param {string} [params.relatedUser] - ID of the user associated with the event (e.g. submitter or performer)
 * @returns {Promise<Object>} Created Notification document
 */
async function createNotification({ recipient, type, title, message, relatedContent, relatedUser }) {
  let recipientId = recipient;
  let recipientEmail = '';

  // Extract ID and retrieve email address if recipient is object or just ID
  if (recipient && typeof recipient === 'object' && recipient._id) {
    recipientId = recipient._id;
    recipientEmail = recipient.email || '';
  } else {
    // If only recipient ID is provided, query the user email
    const recipientUser = await User.findById(recipientId);
    if (recipientUser) {
      recipientEmail = recipientUser.email || '';
    }
  }

  // Create notification record in database
  const notification = new Notification({
    recipient: recipientId,
    type,
    title,
    message,
    relatedContent: relatedContent || null,
    relatedUser: relatedUser || null,
    isRead: false,
    emailSent: false,
  });

  let emailSent = false;
  if (recipientEmail) {
    try {
      const emailResult = await sendNotificationEmail({
        to: recipientEmail,
        subject: title,
        text: message,
      });
      emailSent = !!emailResult.sent;
    } catch (err) {
      console.warn(`[WARNING] Failed to send email for notification: ${err.message}`);
    }
  }

  notification.emailSent = emailSent;
  await notification.save();

  return notification;
}

/**
 * Notify all admins that high risk content has been detected by AI
 *
 * @param {Object} content - The SubmittedContent document
 * @param {Object} moderationResult - The ModerationResult document
 */
async function notifyHighRiskDetection(content, moderationResult) {
  const admins = await User.find({ role: 'admin' });
  const title = `High Risk Content Detected`;
  const message = `High risk content detected (Content ID: ${content._id}). Prediction: "${moderationResult.prediction}" with ${moderationResult.confidence}% confidence. Severity Score: ${moderationResult.severityScore}. Risk Level: ${moderationResult.riskLevel}.`;

  for (const admin of admins) {
    await createNotification({
      recipient: admin._id,
      type: 'HIGH_RISK_DETECTION',
      title,
      message,
      relatedContent: content._id,
      relatedUser: content.submittedBy,
    });
  }
}

/**
 * Notify all admins that content has been escalated for review
 *
 * @param {Object} content - The SubmittedContent document
 * @param {string} escalatedByUserId - ID of the moderator/admin who escalated the content
 */
async function notifyEscalatedReview(content, escalatedByUserId) {
  const admins = await User.find({ role: 'admin' });
  const title = `Content Escalated for Review`;
  const message = `Submitted content (Content ID: ${content._id}) has been escalated for senior review by Moderator ID: ${escalatedByUserId}.`;

  for (const admin of admins) {
    await createNotification({
      recipient: admin._id,
      type: 'ESCALATED_REVIEW',
      title,
      message,
      relatedContent: content._id,
      relatedUser: escalatedByUserId,
    });
  }
}

/**
 * Notify the original submitter that a decision has been taken on their content
 *
 * @param {Object} content - The SubmittedContent document
 * @param {string} action - The review action performed ("approved" or "rejected")
 * @param {string} performedByUserId - ID of the reviewer
 */
async function notifyModeratorAction(content, action, performedByUserId) {
  const performer = await User.findById(performedByUserId);
  const type = performer && performer.role === 'admin' ? 'ADMIN_ACTION' : 'MODERATOR_ACTION';
  
  const actorRoleName = performer && performer.role === 'admin' ? 'Administrator' : 'Moderator';
  const title = `Content Submission ${action.charAt(0).toUpperCase() + action.slice(1)}`;
  const message = `Your submitted content (Content ID: ${content._id}) has been ${action} by an ${actorRoleName}.`;

  await createNotification({
    recipient: content.submittedBy,
    type,
    title,
    message,
    relatedContent: content._id,
    relatedUser: performedByUserId,
  });
}

module.exports = {
  createNotification,
  notifyHighRiskDetection,
  notifyEscalatedReview,
  notifyModeratorAction,
};
