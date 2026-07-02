const express = require('express');
const {
  getModerationResults,
  getFlaggedContent,
  getReviewHistory,
  approveContent,
  rejectContent,
  escalateContent
} = require('../controllers/moderationController');
const {
  approveValidator,
  rejectValidator,
  escalateValidator
} = require('../validators/moderationValidators');
const authMiddleware = require('../middleware/authMiddleware');
const { restrictTo } = require('../middleware/roleMiddleware');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

// Moderation statistics query route requires authentication
router.use(authMiddleware);

/**
 * @swagger
 * /moderation/results:
 *   get:
 *     summary: Retrieve a paginated list of AI moderation results with filters
 *     tags: [Moderation]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: prediction
 *         schema:
 *           type: string
 *           enum: [Safe, Offensive, Toxic, Hate Speech, Spam]
 *         description: Filter results by classification category
 *       - in: query
 *         name: minConfidence
 *         schema:
 *           type: number
 *           minimum: 0
 *           maximum: 100
 *         description: Filter results returning confidence scores equal to or higher than this value
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for paginated list
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Count of items returned in a single page request
 *     responses:
 *       200:
 *         description: Moderation results retrieved successfully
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
 *                   example: Moderation results retrieved successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     items:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           _id:
 *                             type: string
 *                             example: 60b9f1234567890123456790
 *                           content:
 *                             type: object
 *                             properties:
 *                               _id:
 *                                 type: string
 *                                 example: 60b9f1234567890123456789
 *                               text:
 *                                 type: string
 *                                 example: "This is a clean and safe test post..."
 *                               submittedBy:
 *                                 type: object
 *                                 properties:
 *                                   username:
 *                                     type: string
 *                                     example: moderator1
 *                           prediction:
 *                             type: string
 *                             example: Safe
 *                           confidence:
 *                             type: number
 *                             example: 98.42
 *                           classProbabilities:
 *                             type: object
 *                           modelVersion:
 *                             type: string
 *                             example: linear_svm_v1
 *                           evaluatedAt:
 *                             type: string
 *                             format: date-time
 *                     page:
 *                       type: integer
 *                       example: 1
 *                     limit:
 *                       type: integer
 *                       example: 20
 *                     total:
 *                       type: integer
 *                       example: 12
 *                     totalPages:
 *                       type: integer
 *                       example: 1
 *       401:
 *         description: Unauthorized token access
 *       500:
 *         description: Internal Server Error
 */
router.get('/results', getModerationResults);

/**
 * @swagger
 * /moderation/flagged:
 *   get:
 *     summary: Retrieve a paginated list of flagged content
 *     tags: [Moderation]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: riskLevel
 *         schema:
 *           type: string
 *           enum: [LOW, MEDIUM, HIGH, CRITICAL]
 *         description: Filter flagged items by risk level
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for paginated list
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Count of items returned in a single page request
 *     responses:
 *       200:
 *         description: Flagged content retrieved successfully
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
 *                   example: Flagged content list retrieved successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     items:
 *                       type: array
 *                       items:
 *                         type: object
 *                     page:
 *                       type: integer
 *                       example: 1
 *                     limit:
 *                       type: integer
 *                       example: 20
 *                     total:
 *                       type: integer
 *                       example: 1
 *                     totalPages:
 *                       type: integer
 *                       example: 1
 *       401:
 *         description: Unauthorized token access
 *       403:
 *         description: Access forbidden for non-moderators/non-admins
 *       500:
 *         description: Internal Server Error
 */
router.get('/flagged', restrictTo('admin', 'moderator'), getFlaggedContent);

/**
 * @swagger
 * /moderation/history:
 *   get:
 *     summary: Retrieve a paginated list of manual review history
 *     tags: [Moderation]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: reviewedBy
 *         schema:
 *           type: string
 *         description: Filter by reviewer User ID
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for paginated list
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Count of items returned in a single page request
 *     responses:
 *       200:
 *         description: Moderation review history retrieved successfully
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
 *                   example: Moderation review history retrieved successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     items:
 *                       type: array
 *                       items:
 *                         type: object
 *                     page:
 *                       type: integer
 *                       example: 1
 *                     limit:
 *                       type: integer
 *                       example: 20
 *                     total:
 *                       type: integer
 *                       example: 1
 *                     totalPages:
 *                       type: integer
 *                       example: 1
 *       401:
 *         description: Unauthorized token access
 *       403:
 *         description: Access forbidden for non-moderators/non-admins
 *       500:
 *         description: Internal Server Error
 */
router.get('/history', restrictTo('admin', 'moderator'), getReviewHistory);

/**
 * @swagger
 * /moderation/{id}/approve:
 *   patch:
 *     summary: Approve flagged content
 *     tags: [Moderation]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The SubmittedContent ObjectId
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               notes:
 *                 type: string
 *                 maxLength: 1000
 *                 example: "Content is clean and acceptable."
 *     responses:
 *       200:
 *         description: Content approved successfully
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
 *                   example: Content approved successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     content:
 *                       type: object
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized token access
 *       403:
 *         description: Access forbidden for non-moderators/non-admins
 *       404:
 *         description: Content not found
 *       500:
 *         description: Internal Server Error
 */
router.patch('/:id/approve', restrictTo('admin', 'moderator'), approveValidator, validateRequest, approveContent);

/**
 * @swagger
 * /moderation/{id}/reject:
 *   patch:
 *     summary: Reject content
 *     tags: [Moderation]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The SubmittedContent ObjectId
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - reason
 *             properties:
 *               notes:
 *                 type: string
 *                 maxLength: 1000
 *                 example: "Violates community standards."
 *               reason:
 *                 type: string
 *                 maxLength: 1000
 *                 example: "Hate Speech detected in text."
 *     responses:
 *       200:
 *         description: Content rejected successfully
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
 *                   example: Content rejected successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     content:
 *                       type: object
 *       400:
 *         description: Validation failed (e.g. reason is missing)
 *       401:
 *         description: Unauthorized token access
 *       403:
 *         description: Access forbidden for non-moderators/non-admins
 *       404:
 *         description: Content not found
 *       500:
 *         description: Internal Server Error
 */
router.patch('/:id/reject', restrictTo('admin', 'moderator'), rejectValidator, validateRequest, rejectContent);

/**
 * @swagger
 * /moderation/{id}/escalate:
 *   patch:
 *     summary: Escalate content
 *     tags: [Moderation]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The SubmittedContent ObjectId
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - reason
 *             properties:
 *               notes:
 *                 type: string
 *                 maxLength: 1000
 *                 example: "Needs senior admin eyes."
 *               reason:
 *                 type: string
 *                 maxLength: 1000
 *                 example: "Borderline hate speech, requires escalation."
 *     responses:
 *       200:
 *         description: Content escalated successfully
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
 *                   example: Content escalated successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     content:
 *                       type: object
 *       400:
 *         description: Validation failed (e.g. reason is missing)
 *       401:
 *         description: Unauthorized token access
 *       403:
 *         description: Access forbidden for non-moderators/non-admins
 *       404:
 *         description: Content not found
 *       500:
 *         description: Internal Server Error
 */
router.patch('/:id/escalate', restrictTo('admin', 'moderator'), escalateValidator, validateRequest, escalateContent);

module.exports = router;
