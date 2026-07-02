const express = require('express');
const {
  getDashboardStats,
  getTrendStats,
  getCategoryStats,
  getUserStats
} = require('../controllers/analyticsController');
const authMiddleware = require('../middleware/authMiddleware');
const { restrictTo } = require('../middleware/roleMiddleware');

const router = express.Router();

// All analytics routes require authentication and are restricted to admin or moderator roles
router.use(authMiddleware);
router.use(restrictTo('admin', 'moderator'));

/**
 * @swagger
 * /analytics/dashboard:
 *   get:
 *     summary: Retrieve dashboard summary analytics
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard stats retrieved successfully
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
 *                   example: Dashboard stats retrieved successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     totalSubmitted:
 *                       type: integer
 *                       example: 150
 *                     approved:
 *                       type: integer
 *                       example: 100
 *                     rejected:
 *                       type: integer
 *                       example: 30
 *                     escalated:
 *                       type: integer
 *                       example: 10
 *                     pending:
 *                       type: integer
 *                       example: 5
 *                     flagged:
 *                       type: integer
 *                       example: 5
 *                     averageAiConfidence:
 *                       type: number
 *                       format: float
 *                       example: 92.45
 *                     mostCommonCategory:
 *                       type: string
 *                       nullable: true
 *                       example: Toxic
 *       401:
 *         description: Unauthorized token access
 *       403:
 *         description: Access forbidden for non-moderators/non-admins
 *       500:
 *         description: Internal Server Error
 */
router.get('/dashboard', getDashboardStats);

/**
 * @swagger
 * /analytics/trends:
 *   get:
 *     summary: Retrieve time-bucketed counts and detection rate trends
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [daily, weekly, monthly]
 *           default: daily
 *         description: Time-bucket grouping period
 *       - in: query
 *         name: days
 *         schema:
 *           type: integer
 *           default: 30
 *         description: Lookback window in days
 *     responses:
 *       200:
 *         description: Trend stats retrieved successfully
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
 *                   example: Trend stats retrieved successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     period:
 *                       type: string
 *                       example: daily
 *                     buckets:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           date:
 *                             type: string
 *                             example: "2026-06-30"
 *                           totalCount:
 *                             type: integer
 *                             example: 12
 *                           flaggedCount:
 *                             type: integer
 *                             example: 3
 *                           detectionRate:
 *                             type: number
 *                             format: float
 *                             example: 25.00
 *       400:
 *         description: Invalid period or days parameter
 *       401:
 *         description: Unauthorized token access
 *       403:
 *         description: Access forbidden for non-moderators/non-admins
 *       500:
 *         description: Internal Server Error
 */
router.get('/trends', getTrendStats);

/**
 * @swagger
 * /analytics/categories:
 *   get:
 *     summary: Retrieve distribution counts and percentages by prediction category
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Category stats retrieved successfully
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
 *                   example: Category stats retrieved successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     categories:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           label:
 *                             type: string
 *                             example: Safe
 *                           count:
 *                             type: integer
 *                             example: 85
 *                           percentage:
 *                             type: number
 *                             format: float
 *                             example: 56.67
 *       401:
 *         description: Unauthorized token access
 *       403:
 *         description: Access forbidden for non-moderators/non-admins
 *       500:
 *         description: Internal Server Error
 */
router.get('/categories', getCategoryStats);

/**
 * @swagger
 * /analytics/users:
 *   get:
 *     summary: Retrieve top violators, repeat offenders, and most active users datasets
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Limit parameter for returned datasets
 *     responses:
 *       200:
 *         description: User stats retrieved successfully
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
 *                   example: User stats retrieved successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     topViolators:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           userId:
 *                             type: string
 *                             example: 60b9f1234567890123456780
 *                           username:
 *                             type: string
 *                             example: violator1
 *                           email:
 *                             type: string
 *                             example: violator1@test.com
 *                           numberOfViolations:
 *                             type: integer
 *                             example: 5
 *                           accountRiskScore:
 *                             type: number
 *                             example: 85
 *                           lastViolation:
 *                             type: string
 *                             format: date-time
 *                     repeatOffenders:
 *                       type: array
 *                       items:
 *                         type: object
 *                     mostActiveUsers:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           userId:
 *                             type: string
 *                             example: 60b9f1234567890123456781
 *                           username:
 *                             type: string
 *                             example: poweruser1
 *                           totalSubmissions:
 *                             type: integer
 *                             example: 45
 *       400:
 *         description: Invalid limit parameter
 *       401:
 *         description: Unauthorized token access
 *       403:
 *         description: Access forbidden for non-moderators/non-admins
 *       500:
 *         description: Internal Server Error
 */
router.get('/users', getUserStats);

module.exports = router;
