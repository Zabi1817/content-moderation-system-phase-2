const ModerationResult = require('../models/ModerationResult');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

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

module.exports = {
  getModerationResults,
};
