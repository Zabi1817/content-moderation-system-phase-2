const SubmittedContent = require('../models/SubmittedContent');
const ModerationResult = require('../models/ModerationResult');
const FlaggedContent = require('../models/FlaggedContent');
const ReviewLog = require('../models/ReviewLog');
const { getModerationPrediction, AiServiceError } = require('../services/aiServiceClient');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
/**
 * Submit text content for moderation
 * POST /api/content/submit
 */
const submitContent = asyncHandler(async (req, res) => {
  console.log(`[TEMP LOG] Incoming request text: "${req.body.text}"`);
  console.log(`[TEMP LOG] submitContent endpoint invoked. req.body:`, JSON.stringify(req.body));
  const { text } = req.body;
  const userId = req.user.id;

  // 1. Create SubmittedContent document with default status "pending"
  const content = new SubmittedContent({
    text,
    submittedBy: userId,
    status: 'pending',
  });
  
  await content.save();

  try {
    // 2. Call AI service synchronously
    console.log(`[TEMP LOG] Calling getModerationPrediction with text: "${text}"`);
    const predictionResult = await getModerationPrediction(text);

    // 3. Create ModerationResult doc linked to the content
    const moderationResult = new ModerationResult({
      content: content._id,
      prediction: predictionResult.prediction,
      confidence: predictionResult.confidence,
      classProbabilities: predictionResult.classProbabilities,
      modelVersion: 'linear_svm_v1', // default model version
    });
    
    await moderationResult.save();

    // 4. Apply auto-flagging rule:
    // If prediction is "Hate Speech" OR "Toxic" AND confidence >= 70, auto-flag.
    // Else, if prediction is "Safe", auto-approve.
    // For other cases or low-confidence Toxic/Hate Speech, leave as "pending".
    let finalStatus = 'pending';
    if (
      (predictionResult.prediction === 'Hate Speech' || predictionResult.prediction === 'Toxic') &&
      predictionResult.confidence >= 70
    ) {
      finalStatus = 'flagged';
      
      // Create FlaggedContent entry
      const flaggedContent = new FlaggedContent({
        content: content._id,
        moderationResult: moderationResult._id,
        flagReason: `Auto-flagged: ${predictionResult.prediction} detected with ${predictionResult.confidence}% confidence`,
      });
      await flaggedContent.save();
    } else if (predictionResult.prediction === 'Safe') {
      finalStatus = 'approved';
    }

    content.status = finalStatus;
    await content.save();

    // Re-query/populate references to return complete response structure
    const populatedContent = await SubmittedContent.findById(content._id)
      .populate('submittedBy', 'username email');

    console.log(`[TEMP LOG] Final response returned to Swagger:`, JSON.stringify({
      content: populatedContent,
      moderationResult,
    }));

    return res.status(201).json(
      new ApiResponse(
        201,
        {
          content: populatedContent,
          moderationResult,
        },
        'Content submitted and moderated successfully'
      )
    );

  } catch (error) {
    // 5. Fallback: If AI service fails or times out, save content anyway as "pending"
    if (error instanceof AiServiceError || error.isAiServiceUnavailable) {
      console.warn(`Fallback triggered: AI Service unavailable. Saving content ID ${content._id} for manual review.`);
      
      const populatedContent = await SubmittedContent.findById(content._id)
        .populate('submittedBy', 'username email');

      return res.status(202).json({
        success: true,
        data: {
          content: populatedContent,
          moderationResult: null,
        },
        warning: 'AI moderation service unavailable; content saved for manual review.',
      });
    }
    
    // Throw other non-AI integration errors to the global error handler
    throw error;
  }
});

/**
 * Get paginated list of submitted contents
 * GET /api/content
 */
const getContentList = asyncHandler(async (req, res) => {
  const status = req.query.status;
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const skip = (page - 1) * limit;

  const filter = {};
  if (status) {
    filter.status = status;
  }

  const total = await SubmittedContent.countDocuments(filter);
  const totalPages = Math.ceil(total / limit);

  // Populate submittedBy (username, email only) and its linked moderationResult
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
      'Content list retrieved successfully'
    )
  );
});

/**
 * Get single submitted content details
 * GET /api/content/:id
 */
const getContentById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const content = await SubmittedContent.findById(id)
    .populate('submittedBy', 'username email')
    .populate('moderationResult');

  if (!content) {
    throw new ApiError(404, 'Submitted content not found');
  }

  res.status(200).json(
    new ApiResponse(200, content, 'Content details retrieved successfully')
  );
});

/**
 * Update content moderation status manually (Admin only)
 * PATCH /api/content/:id/status
 */
const updateContentStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, notes } = req.body;
  const reviewerId = req.user.id;

  const content = await SubmittedContent.findById(id);
  if (!content) {
    throw new ApiError(404, 'Submitted content not found');
  }

  const previousStatus = content.status;
  content.status = status;
  await content.save();

  // Create a ReviewLog entry
  const reviewLog = new ReviewLog({
    content: content._id,
    reviewedBy: reviewerId,
    previousStatus,
    newStatus: status,
    notes: notes || '',
  });
  await reviewLog.save();

  // Handle FlaggedContent status sync and resolution
  if (previousStatus === 'flagged' && status !== 'flagged') {
    // If we are moving away from flagged status, resolve the flagging issue
    await FlaggedContent.findOneAndUpdate(
      { content: content._id },
      { resolved: true, resolvedBy: reviewerId }
    );
  } else if (status === 'flagged') {
    // If the new status is flagged, ensure a FlaggedContent record exists
    let moderationResult = await ModerationResult.findOne({ content: content._id });
    
    // Fallback: If no moderation result exists (e.g. AI was down during submission),
    // create a placeholder to satisfy the Mongoose schema required validation.
    if (!moderationResult) {
      moderationResult = new ModerationResult({
        content: content._id,
        prediction: 'Offensive', // default to offensive for manual flagging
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
        flagReason: notes || 'Manually flagged by Administrator.',
        resolved: false,
        resolvedBy: null,
      },
      { upsert: true, new: true }
    );
  }

  res.status(200).json(
    new ApiResponse(
      200,
      {
        content,
        reviewLog,
      },
      'Content status updated successfully'
    )
  );
});

module.exports = {
  submitContent,
  getContentList,
  getContentById,
  updateContentStatus,
};
