const SubmittedContent = require('../models/SubmittedContent');
const ModerationResult = require('../models/ModerationResult');
const User = require('../models/User');
const ReviewLog = require('../models/ReviewLog');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Helper to escape string values for CSV safety
 */
const escapeCsvValue = (val) => {
  if (val === null || val === undefined) return '';
  let stringVal = String(val);
  if (stringVal.includes(',') || stringVal.includes('"') || stringVal.includes('\n') || stringVal.includes('\r')) {
    stringVal = `"${stringVal.replace(/"/g, '""')}"`;
  }
  return stringVal;
};

/**
 * Helper function to convert the compiled report data into a formatted CSV string.
 * Uses a sectioned structure since the schema and shape of the data varies by metric.
 */
const buildCsvReport = (report) => {
  let csv = '';

  // Section 1: Summary Metrics
  csv += 'Summary Metrics\n';
  csv += 'Metric,Value\n';
  csv += `Total Content Processed,${escapeCsvValue(report.totalContentProcessed)}\n`;
  csv += `Moderation Accuracy (%),${escapeCsvValue(report.moderationAccuracy !== null ? report.moderationAccuracy.toFixed(2) : 'N/A')}\n`;
  csv += `Average Review Time (Hours),${escapeCsvValue(report.averageReviewTimeHours !== null ? report.averageReviewTimeHours.toFixed(2) : 'N/A')}\n`;
  csv += '\n';

  // Section 2: Most Common Violations
  csv += 'Most Common Violations\n';
  csv += 'Prediction Category,Count\n';
  if (report.mostCommonViolations && report.mostCommonViolations.length > 0) {
    report.mostCommonViolations.forEach(item => {
      csv += `${escapeCsvValue(item.prediction)},${escapeCsvValue(item.count)}\n`;
    });
  } else {
    csv += 'N/A,0\n';
  }
  csv += '\n';

  // Section 3: High Risk Users
  csv += 'High Risk Users (Account Risk Score >= 50)\n';
  csv += 'User ID,Username,Account Risk Score,Number of Violations\n';
  if (report.highRiskUsers && report.highRiskUsers.length > 0) {
    report.highRiskUsers.forEach(user => {
      csv += `${escapeCsvValue(user.userId)},${escapeCsvValue(user.username)},${escapeCsvValue(user.accountRiskScore)},${escapeCsvValue(user.numberOfViolations)}\n`;
    });
  } else {
    csv += 'N/A,N/A,N/A,N/A\n';
  }
  csv += '\n';

  // Section 4: Recent Escalations
  csv += 'Recent Escalations\n';
  csv += 'Content ID,Text,Submitted By,Review Date,Review Reason,Review Notes\n';
  if (report.recentEscalations && report.recentEscalations.length > 0) {
    report.recentEscalations.forEach(item => {
      const textVal = item.text || '';
      const submittedByVal = item.submittedBy ? item.submittedBy.username : 'Unknown';
      const reviewDateVal = item.reviewDate ? new Date(item.reviewDate).toISOString() : 'N/A';
      csv += `${escapeCsvValue(item._id)},${escapeCsvValue(textVal)},${escapeCsvValue(submittedByVal)},${escapeCsvValue(reviewDateVal)},${escapeCsvValue(item.reviewReason)},${escapeCsvValue(item.reviewNotes)}\n`;
    });
  } else {
    csv += 'N/A,N/A,N/A,N/A,N/A,N/A\n';
  }

  return csv;
};

/**
 * Compile summary report of content moderation actions and metrics
 * GET /api/reports/summary
 */
const getSummaryReport = asyncHandler(async (req, res) => {
  const format = req.query.format || 'json';
  const { startDate, endDate } = req.query;

  if (!['json', 'csv'].includes(format)) {
    throw new ApiError(400, 'Invalid format parameter. Valid options are: json, csv');
  }

  // Parse date range if provided
  let start = null;
  let end = null;
  if (startDate) {
    start = new Date(startDate);
    if (isNaN(start.getTime())) {
      throw new ApiError(400, 'Invalid startDate format. Must be a valid ISO Date string.');
    }
  }
  if (endDate) {
    end = new Date(endDate);
    if (isNaN(end.getTime())) {
      throw new ApiError(400, 'Invalid endDate format. Must be a valid ISO Date string.');
    }
  }

  // 1. Total Content Processed within date range
  const contentFilter = {};
  if (start || end) {
    contentFilter.createdAt = {};
    if (start) contentFilter.createdAt.$gte = start;
    if (end) contentFilter.createdAt.$lte = end;
  }
  const totalContentProcessed = await SubmittedContent.countDocuments(contentFilter);

  // 2. Moderation Accuracy
  // DEFINITION: The percentage of AI-flagged content (status "flagged" from auto-flagging)
  // that was subsequently confirmed (not overturned to "approved") by a human reviewer.
  // We query ReviewLog records starting with a previousStatus of "flagged".
  // Note: "Accuracy" here represents the level of agreement between the auto-flagging AI
  // and the manual reviewers, rather than absolute ground-truth accuracy.
  const reviewLogPipeline = [
    { $match: { previousStatus: 'flagged' } },
    {
      $lookup: {
        from: 'submittedcontents',
        localField: 'content',
        foreignField: '_id',
        as: 'contentDetails'
      }
    },
    { $unwind: '$contentDetails' }
  ];

  if (start || end) {
    const contentMatch = {};
    if (start) contentMatch['contentDetails.createdAt'] = { $gte: start };
    if (end) {
      if (!contentMatch['contentDetails.createdAt']) {
        contentMatch['contentDetails.createdAt'] = {};
      }
      contentMatch['contentDetails.createdAt'].$lte = end;
    }
    reviewLogPipeline.push({ $match: contentMatch });
  }

  reviewLogPipeline.push({
    $group: {
      _id: null,
      totalFlaggedAndReviewed: { $sum: 1 },
      confirmedFlagged: { $sum: { $cond: [{ $ne: ['$newStatus', 'approved'] }, 1, 0] } }
    }
  });

  const accuracyResult = await ReviewLog.aggregate(reviewLogPipeline);
  let moderationAccuracy = null;
  if (accuracyResult && accuracyResult.length > 0) {
    const { totalFlaggedAndReviewed, confirmedFlagged } = accuracyResult[0];
    moderationAccuracy = totalFlaggedAndReviewed > 0
      ? parseFloat(((confirmedFlagged / totalFlaggedAndReviewed) * 100).toFixed(2))
      : 100.00;
  } else {
    moderationAccuracy = 100.00; // Default when no flagged content has been reviewed yet
  }

  // 3. Average Review Time (Hours)
  // Average of (reviewDate - createdAt) in hours across content with a reviewDate (within date range)
  const reviewTimeFilter = { reviewDate: { $ne: null } };
  if (start || end) {
    reviewTimeFilter.createdAt = {};
    if (start) reviewTimeFilter.createdAt.$gte = start;
    if (end) reviewTimeFilter.createdAt.$lte = end;
  }

  const reviewTimeResult = await SubmittedContent.aggregate([
    { $match: reviewTimeFilter },
    {
      $project: {
        reviewDurationMs: { $subtract: ['$reviewDate', '$createdAt'] }
      }
    },
    {
      $group: {
        _id: null,
        avgDurationMs: { $avg: '$reviewDurationMs' }
      }
    }
  ]);

  let averageReviewTimeHours = 0.00;
  if (reviewTimeResult && reviewTimeResult.length > 0) {
    const avgDurationMs = reviewTimeResult[0].avgDurationMs;
    averageReviewTimeHours = parseFloat((avgDurationMs / (1000 * 60 * 60)).toFixed(2));
  }

  // 4. Most Common Violations
  // Top 5 predictions among flagged, escalated, and rejected content (within date range)
  const violationPipeline = [
    {
      $lookup: {
        from: 'submittedcontents',
        localField: 'content',
        foreignField: '_id',
        as: 'contentDetails'
      }
    },
    { $unwind: '$contentDetails' },
    {
      $match: {
        'contentDetails.status': { $in: ['flagged', 'escalated', 'rejected'] }
      }
    }
  ];

  if (start || end) {
    const contentMatch = {};
    if (start) contentMatch['contentDetails.createdAt'] = { $gte: start };
    if (end) {
      if (!contentMatch['contentDetails.createdAt']) {
        contentMatch['contentDetails.createdAt'] = {};
      }
      contentMatch['contentDetails.createdAt'].$lte = end;
    }
    violationPipeline.push({ $match: contentMatch });
  }

  violationPipeline.push(
    {
      $group: {
        _id: '$prediction',
        count: { $sum: 1 }
      }
    },
    { $sort: { count: -1 } },
    { $limit: 5 },
    {
      $project: {
        _id: 0,
        prediction: '$_id',
        count: 1
      }
    }
  );

  const mostCommonViolations = await ModerationResult.aggregate(violationPipeline);

  // 5. High Risk Users
  // Users with accountRiskScore >= 50, sorted descending, top 10
  const highRiskUsersRaw = await User.find({ accountRiskScore: { $gte: 50 } })
    .sort({ accountRiskScore: -1 })
    .limit(10)
    .select('username accountRiskScore numberOfViolations');

  const highRiskUsers = highRiskUsersRaw.map(user => ({
    userId: user._id,
    username: user.username,
    accountRiskScore: user.accountRiskScore,
    numberOfViolations: user.numberOfViolations
  }));

  // 6. Recent Escalations
  // Most recent 10 content submissions with status "escalated", sorted by reviewDate descending
  const recentEscalationsRaw = await SubmittedContent.find({
    status: 'escalated',
    ...(start || end ? {
      createdAt: {
        ...(start ? { $gte: start } : {}),
        ...(end ? { $lte: end } : {})
      }
    } : {})
  })
    .populate('submittedBy', 'username email')
    .populate('moderationResult')
    .sort({ reviewDate: -1 })
    .limit(10);

  // Format response depending on format param
  const reportData = {
    totalContentProcessed,
    moderationAccuracy,
    averageReviewTimeHours,
    mostCommonViolations,
    highRiskUsers,
    recentEscalations: recentEscalationsRaw
  };

  if (format === 'json') {
    res.status(200).json(
      new ApiResponse(200, reportData, 'Summary report compiled successfully')
    );
  } else if (format === 'csv') {
    const csvContent = buildCsvReport(reportData);
    const filename = `moderation_report_${Date.now()}.csv`;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).send(csvContent);
  }
});

module.exports = {
  getSummaryReport
};
