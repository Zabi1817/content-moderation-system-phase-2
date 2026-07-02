const SubmittedContent = require('../models/SubmittedContent');
const ModerationResult = require('../models/ModerationResult');
const User = require('../models/User');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Get dashboard analytics statistics
 * GET /api/analytics/dashboard
 */
const getDashboardStats = asyncHandler(async (req, res) => {
  // Aggregate stats on SubmittedContent
  const submittedStats = await SubmittedContent.aggregate([
    {
      $group: {
        _id: null,
        totalSubmitted: { $sum: 1 },
        approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
        rejected: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
        escalated: { $sum: { $cond: [{ $eq: ['$status', 'escalated'] }, 1, 0] } },
        pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
        flagged: { $sum: { $cond: [{ $eq: ['$status', 'flagged'] }, 1, 0] } }
      }
    }
  ]);

  const stats = submittedStats[0] || {
    totalSubmitted: 0,
    approved: 0,
    rejected: 0,
    escalated: 0,
    pending: 0,
    flagged: 0
  };

  // Aggregate confidence on ModerationResult
  const confidenceStats = await ModerationResult.aggregate([
    {
      $group: {
        _id: null,
        averageAiConfidence: { $avg: '$confidence' }
      }
    }
  ]);

  const averageAiConfidence = confidenceStats[0] && confidenceStats[0].averageAiConfidence !== undefined
    ? parseFloat(confidenceStats[0].averageAiConfidence.toFixed(2))
    : 0.00;

  // Aggregate most common category on ModerationResult (prediction with highest count)
  const predictionStats = await ModerationResult.aggregate([
    {
      $group: {
        _id: '$prediction',
        count: { $sum: 1 }
      }
    },
    {
      $sort: { count: -1, _id: 1 }
    },
    {
      $limit: 1
    }
  ]);

  const mostCommonCategory = predictionStats[0] ? predictionStats[0]._id : null;

  res.status(200).json(
    new ApiResponse(
      200,
      {
        totalSubmitted: stats.totalSubmitted,
        approved: stats.approved,
        rejected: stats.rejected,
        escalated: stats.escalated,
        pending: stats.pending,
        flagged: stats.flagged,
        averageAiConfidence,
        mostCommonCategory
      },
      'Dashboard stats retrieved successfully'
    )
  );
});

/**
 * Get time-bucketed moderation counts and detection rate trends
 * GET /api/analytics/trends
 */
const getTrendStats = asyncHandler(async (req, res) => {
  const period = req.query.period || 'daily';
  const daysLimitStr = req.query.days || '30';
  const daysLimit = parseInt(daysLimitStr, 10);

  if (!['daily', 'weekly', 'monthly'].includes(period)) {
    throw new ApiError(400, 'Invalid period parameter. Valid options are: daily, weekly, monthly');
  }

  if (isNaN(daysLimit) || daysLimit <= 0) {
    throw new ApiError(400, 'Invalid days parameter. It must be a positive integer.');
  }

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - daysLimit);
  startDate.setHours(0, 0, 0, 0);

  const matchStage = {
    $match: {
      createdAt: { $gte: startDate }
    }
  };

  let groupStage;
  let projectStage;

  if (period === 'daily') {
    groupStage = {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        totalCount: { $sum: 1 },
        flaggedCount: { $sum: { $cond: [{ $in: ['$status', ['flagged', 'escalated']] }, 1, 0] } }
      }
    };
    projectStage = {
      $project: {
        _id: 0,
        date: '$_id',
        totalCount: 1,
        flaggedCount: 1,
        detectionRate: {
          $cond: [
            { $eq: ['$totalCount', 0] },
            0,
            { $round: [{ $multiply: [{ $divide: ['$flaggedCount', '$totalCount'] }, 100] }, 2] }
          ]
        }
      }
    };
  } else if (period === 'weekly') {
    groupStage = {
      $group: {
        _id: {
          week: { $isoWeek: '$createdAt' },
          year: { $isoWeekYear: '$createdAt' }
        },
        totalCount: { $sum: 1 },
        flaggedCount: { $sum: { $cond: [{ $in: ['$status', ['flagged', 'escalated']] }, 1, 0] } }
      }
    };
    projectStage = {
      $project: {
        _id: 0,
        date: {
          $concat: [
            { $toString: '$_id.year' },
            '-W',
            {
              $cond: [
                { $lt: ['$_id.week', 10] },
                { $concat: ['0', { $toString: '$_id.week' }] },
                { $toString: '$_id.week' }
              ]
            }
          ]
        },
        totalCount: 1,
        flaggedCount: 1,
        detectionRate: {
          $cond: [
            { $eq: ['$totalCount', 0] },
            0,
            { $round: [{ $multiply: [{ $divide: ['$flaggedCount', '$totalCount'] }, 100] }, 2] }
          ]
        }
      }
    };
  } else { // monthly
    groupStage = {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
        totalCount: { $sum: 1 },
        flaggedCount: { $sum: { $cond: [{ $in: ['$status', ['flagged', 'escalated']] }, 1, 0] } }
      }
    };
    projectStage = {
      $project: {
        _id: 0,
        date: '$_id',
        totalCount: 1,
        flaggedCount: 1,
        detectionRate: {
          $cond: [
            { $eq: ['$totalCount', 0] },
            0,
            { $round: [{ $multiply: [{ $divide: ['$flaggedCount', '$totalCount'] }, 100] }, 2] }
          ]
        }
      }
    };
  }

  const sortStage = { $sort: { date: 1 } };

  const buckets = await SubmittedContent.aggregate([
    matchStage,
    groupStage,
    projectStage,
    sortStage
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        period,
        buckets
      },
      'Trend stats retrieved successfully'
    )
  );
});

/**
 * Get category distribution statistics
 * GET /api/analytics/categories
 */
const getCategoryStats = asyncHandler(async (req, res) => {
  const totalResults = await ModerationResult.countDocuments();

  const groupResults = await ModerationResult.aggregate([
    {
      $group: {
        _id: '$prediction',
        count: { $sum: 1 }
      }
    }
  ]);

  const knownCategories = ['Safe', 'Offensive', 'Toxic', 'Hate Speech', 'Spam'];
  const categoryMap = {};

  knownCategories.forEach(cat => {
    categoryMap[cat] = {
      label: cat,
      count: 0,
      percentage: 0.00
    };
  });

  groupResults.forEach(item => {
    if (categoryMap[item._id] !== undefined) {
      categoryMap[item._id].count = item.count;
      categoryMap[item._id].percentage = totalResults > 0
        ? parseFloat(((item.count / totalResults) * 100).toFixed(2))
        : 0.00;
    }
  });

  const categories = knownCategories.map(cat => categoryMap[cat]);

  res.status(200).json(
    new ApiResponse(
      200,
      { categories },
      'Category stats retrieved successfully'
    )
  );
});

/**
 * Get top violators, repeat offenders, and most active users statistics
 * GET /api/analytics/users
 */
const getUserStats = asyncHandler(async (req, res) => {
  const limitStr = req.query.limit || '10';
  const limit = parseInt(limitStr, 10);

  if (isNaN(limit) || limit <= 0) {
    throw new ApiError(400, 'Invalid limit parameter. It must be a positive integer.');
  }

  // 1. Get topViolators
  const topViolatorsRaw = await User.find()
    .sort({ numberOfViolations: -1 })
    .limit(limit)
    .select('username email numberOfViolations accountRiskScore lastViolation');

  const topViolators = topViolatorsRaw.map(user => ({
    userId: user._id,
    username: user.username,
    email: user.email,
    numberOfViolations: user.numberOfViolations,
    accountRiskScore: user.accountRiskScore,
    lastViolation: user.lastViolation
  }));

  // 2. repeatOffenders (numberOfViolations >= 2) - filtered from same query result
  const repeatOffenders = topViolators.filter(user => user.numberOfViolations >= 2);

  // 3. mostActiveUsers: aggregate SubmittedContent count by submittedBy
  const activeUsersStats = await SubmittedContent.aggregate([
    {
      $group: {
        _id: '$submittedBy',
        totalSubmissions: { $sum: 1 }
      }
    },
    {
      $sort: { totalSubmissions: -1 }
    },
    {
      $limit: limit
    },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'userDetails'
      }
    },
    {
      $unwind: '$userDetails'
    },
    {
      $project: {
        _id: 0,
        userId: '$_id',
        username: '$userDetails.username',
        totalSubmissions: 1
      }
    }
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        topViolators,
        repeatOffenders,
        mostActiveUsers: activeUsersStats
      },
      'User stats retrieved successfully'
    )
  );
});

module.exports = {
  getDashboardStats,
  getTrendStats,
  getCategoryStats,
  getUserStats
};
