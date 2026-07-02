const express = require('express');
const { getSummaryReport } = require('../controllers/reportController');
const authMiddleware = require('../middleware/authMiddleware');
const { restrictTo } = require('../middleware/roleMiddleware');

const router = express.Router();

// Report summary endpoint requires authentication and is restricted to admin role
router.use(authMiddleware);
router.use(restrictTo('admin'));

/**
 * @swagger
 * /reports/summary:
 *   get:
 *     summary: Compile system-wide moderation summary report
 *     description: >
 *       Compiles administrative review metrics.
 *       Supports two output formats via the `format` query parameter:
 *       
 *       1. `json` (default): Returns the compiled report as a JSON object.
 *       
 *       2. `csv`: Triggers a file download containing a section-by-section breakdown of the metrics.
 *       When `format=csv` is selected, the server returns the raw CSV data with `Content-Type: text/csv` 
 *       and a `Content-Disposition: attachment; filename="moderation_report_<timestamp>.csv"` header.
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: format
 *         schema:
 *           type: string
 *           enum: [json, csv]
 *           default: json
 *         description: Format of the returned report
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date filter (inclusive, ISO 8601 string) for content creation time
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: End date filter (inclusive, ISO 8601 string) for content creation time
 *     responses:
 *       200:
 *         description: Report generated successfully. Returns JSON payload if format is 'json', or a CSV file attachment if format is 'csv'.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Summary report compiled successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     totalContentProcessed:
 *                       type: integer
 *                       example: 250
 *                     moderationAccuracy:
 *                       type: number
 *                       format: float
 *                       example: 87.50
 *                       description: Percentage of AI-flagged content subsequently confirmed (not approved) by a human reviewer.
 *                     averageReviewTimeHours:
 *                       type: number
 *                       format: float
 *                       example: 2.15
 *                     mostCommonViolations:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           prediction:
 *                             type: string
 *                             example: Hate Speech
 *                           count:
 *                             type: integer
 *                             example: 15
 *                     highRiskUsers:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           userId:
 *                             type: string
 *                             example: 60b9f1234567890123456780
 *                           username:
 *                             type: string
 *                             example: riskyuser1
 *                           accountRiskScore:
 *                             type: integer
 *                             example: 65
 *                           numberOfViolations:
 *                             type: integer
 *                             example: 3
 *                     recentEscalations:
 *                       type: array
 *                       items:
 *                         type: object
 *           text/csv:
 *             schema:
 *               type: string
 *               format: binary
 *               description: Sectioned raw CSV text content (for file download)
 *       400:
 *         description: Invalid format or date parameter value
 *       401:
 *         description: Unauthorized token access
 *       403:
 *         description: Access forbidden for non-admin users
 *       500:
 *         description: Internal Server Error
 */
router.get('/summary', getSummaryReport);

module.exports = router;
