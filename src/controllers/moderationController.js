const ModerationResult = require('../models/ModerationResult');
const SubmittedContent = require('../models/SubmittedContent');
const FlaggedContent = require('../models/FlaggedContent');
const ReviewLog = require('../models/ReviewLog');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { incrementUserViolation } = require('../services/severityService');

/**
 * Get paginated list of moderation results with filtering options
 * GET /api/moderation/results
 */
const getModerationResults = asyncHandler(async (req, res) => {
  const { prediction, minConfidence } = req.query;
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const skip = (page - 1) * limit;

  // Build dynamic filtering criteria
  const filter = {};
  
  if (prediction) {
    filter.prediction = prediction;
  }
  
  if (minConfidence) {
    filter.confidence = { $gte: parseFloat(minConfidence) };
  }

  // Count total matches for pagination headers
  const total = await ModerationResult.countDocuments(filter);
  const totalPages = Math.ceil(total / limit);

  // Retrieve matching results, populating content text and the username of the submitter
  const items = await ModerationResult.find(filter)
    .populate({
      path: 'content',
      select: 'text submittedBy',
      populate: {
        path: 'submittedBy',
        select: 'username',
      },
    })
    .sort({ evaluatedAt: -1 })
    .skip(skip)
    .limit(limit);

  // Format response: Truncate content text to 200 characters as requested
  const formattedItems = items.map((item) => {
    const itemObj = item.toJSON ? item.toJSON() : item;
    
    if (itemObj.content) {
      const originalText = itemObj.content.text || '';
      if (originalText.length > 200) {
        itemObj.content.text = originalText.substring(0, 200) + '...';
      }
    }
    
    return itemObj;
  });

  res.status(200).json(
    new ApiResponse(
      200,
      {
        items: formattedItems,
        page,
        limit,
        total,
        totalPages,
      },
      'Moderation results retrieved successfully'
    )
  );
});

/**
 * Get paginated list of flagged content
 * GET /api/moderation/flagged
 */
const getFlaggedContent = asyncHandler(async (req, res) => {
  const { riskLevel } = req.query;
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const skip = (page - 1) * limit;

  const filter = { status: 'flagged' };

  // If riskLevel filter is provided, find matching ModerationResults content IDs first
  if (riskLevel) {
    const matchingResults = await ModerationResult.find({ riskLevel }).select('content');
    const contentIds = matchingResults.map(r => r.content);
    filter._id = { $in: contentIds };
  }

  const total = await SubmittedContent.countDocuments(filter);
  const totalPages = Math.ceil(total / limit);

  const items = await SubmittedContent.find(filter)
    .populate('submittedBy', 'username email')
    .populate('moderationResult')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        items,
        page,
        limit,
        total,
        totalPages,
      },
      'Flagged content list retrieved successfully'
    )
  );
});

/**
 * Get paginated list of manual review history
 * GET /api/moderation/history
 */
const getReviewHistory = asyncHandler(async (req, res) => {
  const { reviewedBy } = req.query;
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const skip = (page - 1) * limit;

  const filter = { reviewedBy: { $ne: null } };

  if (reviewedBy) {
    filter.reviewedBy = reviewedBy;
  }

  const total = await SubmittedContent.countDocuments(filter);
  const totalPages = Math.ceil(total / limit);

  const items = await SubmittedContent.find(filter)
    .populate('submittedBy', 'username email')
    .populate('reviewedBy', 'username email')
    .populate('moderationResult')
    .sort({ reviewDate: -1 })
    .skip(skip)
    .limit(limit);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        items,
        page,
        limit,
        total,
        totalPages,
      },
      'Moderation review history retrieved successfully'
    )
  );
});

/**
 * Approve flagged content
 * PATCH /api/moderation/:id/approve
 */
const approveContent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { notes } = req.body;
  const reviewerId = req.user.id;

  const content = await SubmittedContent.findById(id);
  if (!content) {
    throw new ApiError(404, 'Submitted content not found');
  }

  const previousStatus = content.status;
  
  content.status = 'approved';
  content.reviewedBy = reviewerId;
  content.reviewDate = new Date();
  content.reviewNotes = notes || '';
  content.reviewReason = '';
  await content.save();

  // Create ReviewLog entry
  const reviewLog = new ReviewLog({
    content: content._id,
    reviewedBy: reviewerId,
    previousStatus,
    newStatus: 'approved',
    notes: notes || '',
  });
  await reviewLog.save();

  // Resolve FlaggedContent if previous status was flagged
  if (previousStatus === 'flagged') {
    await FlaggedContent.findOneAndUpdate(
      { content: content._id },
      { resolved: true, resolvedBy: reviewerId }
    );
  }

  // Wire Notification: notify the submitter of approval
  try {
    const { notifyModeratorAction } = require('../services/notificationService');
    await notifyModeratorAction(content, 'approved', reviewerId);
  } catch (err) {
    console.warn(`[WARNING] notifyModeratorAction for approval failed: ${err.message}`);
  }

  // Fetch populated content to return
  const populatedContent = await SubmittedContent.findById(content._id)
    .populate('submittedBy', 'username email')
    .populate('reviewedBy', 'username email')
    .populate('moderationResult');

  res.status(200).json(
    new ApiResponse(
      200,
      { content: populatedContent },
      'Content approved successfully'
    )
  );
});

/**
 * Reject content
 * PATCH /api/moderation/:id/reject
 */
const rejectContent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { notes, reason } = req.body;
  const reviewerId = req.user.id;

  const content = await SubmittedContent.findById(id);
  if (!content) {
    throw new ApiError(404, 'Submitted content not found');
  }

  const previousStatus = content.status;

  content.status = 'rejected';
  content.reviewedBy = reviewerId;
  content.reviewDate = new Date();
  content.reviewNotes = notes || '';
  content.reviewReason = reason;
  await content.save();

  // Create ReviewLog entry
  const reviewLog = new ReviewLog({
    content: content._id,
    reviewedBy: reviewerId,
    previousStatus,
    newStatus: 'rejected',
    notes: notes || '',
  });
  await reviewLog.save();

  // Resolve FlaggedContent if previous status was flagged
  if (previousStatus === 'flagged') {
    await FlaggedContent.findOneAndUpdate(
      { content: content._id },
      { resolved: true, resolvedBy: reviewerId }
    );
  }

  // Wire Notification: notify the submitter of rejection
  try {
    const { notifyModeratorAction } = require('../services/notificationService');
    await notifyModeratorAction(content, 'rejected', reviewerId);
  } catch (err) {
    console.warn(`[WARNING] notifyModeratorAction for rejection failed: ${err.message}`);
  }

  const populatedContent = await SubmittedContent.findById(content._id)
    .populate('submittedBy', 'username email')
    .populate('reviewedBy', 'username email')
    .populate('moderationResult');

  res.status(200).json(
    new ApiResponse(
      200,
      { content: populatedContent },
      'Content rejected successfully'
    )
  );
});

/**
 * Escalate content
 * PATCH /api/moderation/:id/escalate
 */
const escalateContent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { notes, reason } = req.body;
  const reviewerId = req.user.id;

  const content = await SubmittedContent.findById(id);
  if (!content) {
    throw new ApiError(404, 'Submitted content not found');
  }

  const previousStatus = content.status;

  content.status = 'escalated';
  content.reviewedBy = reviewerId;
  content.reviewDate = new Date();
  content.reviewNotes = notes || '';
  content.reviewReason = reason;
  await content.save();

  // Create ReviewLog entry
  const reviewLog = new ReviewLog({
    content: content._id,
    reviewedBy: reviewerId,
    previousStatus,
    newStatus: 'escalated',
    notes: notes || '',
  });
  await reviewLog.save();

  // For escalation, we keep the FlaggedContent unresolved but sync/create a FlaggedContent entry
  let moderationResult = await ModerationResult.findOne({ content: content._id });
  if (!moderationResult) {
    moderationResult = new ModerationResult({
      content: content._id,
      prediction: 'Offensive',
      confidence: 100,
      classProbabilities: { Offensive: 100 },
      modelVersion: 'manual_override_v1',
    });
    await moderationResult.save();
  }

  await FlaggedContent.findOneAndUpdate(
    { content: content._id },
    {
      content: content._id,
      moderationResult: moderationResult._id,
      flagReason: reason || 'Escalated by Admin/Moderator.',
      resolved: false,
      resolvedBy: null,
    },
    { upsert: true, new: true }
  );

  // Increment user violations
  if (previousStatus !== 'escalated') {
    await incrementUserViolation(content.submittedBy);
  }

  // Wire Notification: notify admins of escalation
  try {
    const { notifyEscalatedReview } = require('../services/notificationService');
    await notifyEscalatedReview(content, reviewerId);
  } catch (err) {
    console.warn(`[WARNING] notifyEscalatedReview failed: ${err.message}`);
  }

  const populatedContent = await SubmittedContent.findById(content._id)
    .populate('submittedBy', 'username email')
    .populate('reviewedBy', 'username email')
    .populate('moderationResult');

  res.status(200).json(
    new ApiResponse(
      200,
      { content: populatedContent },
      'Content escalated successfully'
    )
  );
});

module.exports = {
  getModerationResults,
  getFlaggedContent,
  getReviewHistory,
  approveContent,
  rejectContent,
  escalateContent,
};
