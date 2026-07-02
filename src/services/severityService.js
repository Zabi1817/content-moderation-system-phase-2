const User = require('../models/User');

/**
 * Tokenizes text, checks active keywords as whole-word matches, 
 * sums the (matches * weight) for all lists, and caps the result at 100.
 * 
 * @param {string} text - The input text content
 * @param {Array} keywordLists - Active KeywordList documents from the database
 * @returns {number} Capped score 0-100
 */
function calculateKeywordScore(text, keywordLists) {
  if (!text) return 0;
  const cleanText = text.toLowerCase();
  let totalScore = 0;

  for (const list of keywordLists) {
    if (!list.isActive) continue;
    let matches = 0;
    for (const keyword of list.keywords) {
      // Escape regex chars to prevent regex injection issues
      const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Create a regex matching word boundaries to avoid substring false positives
      const regex = new RegExp(`\\b${escaped}\\b`, 'i');
      if (regex.test(cleanText)) {
        matches++;
      }
    }
    totalScore += matches * list.severityWeight;
  }
  return Math.min(totalScore, 100);
}

/**
 * Calculates a repeat offender score based on user violations.
 * Appplies a decay if the last violation was over 30 days ago.
 * 
 * Score Formula: min(violations * 15, 100)
 * 
 * @param {string} userId - User Object ID
 * @returns {Promise<number>} Score 0-100
 */
async function calculateRepeatOffenderScore(userId) {
  const user = await User.findById(userId);
  if (!user) return 0;

  let violations = user.numberOfViolations || 0;
  if (user.lastViolation) {
    const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;
    const elapsed = Date.now() - new Date(user.lastViolation).getTime();
    if (elapsed > thirtyDaysInMs) {
      // Decay: treat violation count as halved for scoring
      violations = violations / 2;
    }
  }

  const score = Math.min(violations * 15, 100);
  return Math.max(0, score);
}

/**
 * Computes a weighted severity score using AI confidence, keyword hits, and history.
 * 
 * Business Logic Weights:
 * - AI Confidence (only if prediction != 'Safe'): 50%
 * - Keyword Score: 30%
 * - Repeat Offender Score: 20%
 * 
 * @param {Object} params
 * @param {number} params.aiConfidence - AI prediction confidence
 * @param {string} params.prediction - AI prediction text
 * @param {number} params.keywordScore - Score from keyword hits
 * @param {number} params.repeatOffenderScore - Score from user history
 * @returns {number} Score 0-100
 */
function calculateSeverityScore({ aiConfidence, prediction, keywordScore, repeatOffenderScore }) {
  const aiComponent = prediction === 'Safe' ? 0 : (aiConfidence || 0);
  
  const score = (aiComponent * 0.5) + (keywordScore * 0.3) + (repeatOffenderScore * 0.2);
  return Math.min(100, Math.max(0, score));
}

/**
 * Maps a numeric severity score to a discrete risk level.
 * 
 * Ranges:
 * - 0-25: LOW
 * - 26-50: MEDIUM
 * - 51-75: HIGH
 * - 76-100: CRITICAL
 * 
 * @param {number} severityScore - Calculated severity score
 * @returns {string} LOW | MEDIUM | HIGH | CRITICAL
 */
function getRiskLevel(severityScore) {
  if (severityScore <= 25) return 'LOW';
  if (severityScore <= 50) return 'MEDIUM';
  if (severityScore <= 75) return 'HIGH';
  return 'CRITICAL';
}

/**
 * Increments user violations counter, sets violation date,
 * and updates user's account risk score based on history.
 * 
 * @param {string} userId - User Object ID
 * @returns {Promise<Object>} The updated User document
 */
async function incrementUserViolation(userId) {
  const user = await User.findById(userId);
  if (!user) return null;

  user.numberOfViolations = (user.numberOfViolations || 0) + 1;
  user.lastViolation = new Date();

  // Recalculate risk score. Because lastViolation is now, decay does not apply.
  const score = Math.min(user.numberOfViolations * 15, 100);
  user.accountRiskScore = score;

  await user.save();
  return user;
}

module.exports = {
  calculateKeywordScore,
  calculateRepeatOffenderScore,
  calculateSeverityScore,
  getRiskLevel,
  incrementUserViolation,
};
