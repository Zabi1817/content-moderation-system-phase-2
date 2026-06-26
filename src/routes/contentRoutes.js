const express = require('express');
const {
  submitContent,
  getContentList,
  getContentById,
  updateContentStatus,
} = require('../controllers/contentController');
const {
  submitContentValidator,
  updateStatusValidator,
  idParamValidator,
} = require('../validators/contentValidators');
const authMiddleware = require('../middleware/authMiddleware');
const { restrictTo } = require('../middleware/roleMiddleware');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

// All routes here require authentication (admin or moderator)
router.use(authMiddleware);

/**
 * @swagger
 * /content/submit:
 *   post:
 *     summary: Submit content for real-time AI moderation and persistence
 *     tags: [Content]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - text
 *             properties:
 *               text:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 5000
 *                 example: "This is a clean and safe test post."
 *     responses:
 *       201:
 *         description: Content submitted and AI moderation executed successfully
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
 *                   example: Content submitted and moderated successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     content:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           example: 60b9f1234567890123456789
 *                         text:
 *                           type: string
 *                           example: "This is a clean and safe test post."
 *                         submittedBy:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                               example: 60b9f1234567890123456788
 *                             username:
 *                               type: string
 *                               example: moderator1
 *                             email:
 *                               type: string
 *                               example: moderator1@example.com
 *                         status:
 *                           type: string
 *                           example: approved
 *                         createdAt:
 *                           type: string
 *                           format: date-time
 *                         updatedAt:
 *                           type: string
 *                           format: date-time
 *                     moderationResult:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           example: 60b9f1234567890123456790
 *                         content:
 *                           type: string
 *                           example: 60b9f1234567890123456789
 *                         prediction:
 *                           type: string
 *                           example: Safe
 *                         confidence:
 *                           type: number
 *                           example: 98.42
 *                         classProbabilities:
 *                           type: object
 *                           properties:
 *                             Safe:
 *                               type: number
 *                               example: 98.42
 *                             Offensive:
 *                               type: number
 *                               example: 1.05
 *                             Toxic:
 *                               type: number
 *                               example: 0.23
 *                             Hate Speech:
 *                               type: number
 *                               example: 0.15
 *                             Spam:
 *                               type: number
 *                               example: 0.15
 *                         modelVersion:
 *                           type: string
 *                           example: linear_svm_v1
 *                         evaluatedAt:
 *                           type: string
 *                           format: date-time
 *       202:
 *         description: AI moderation service is down; content saved anyway with pending status
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     content:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           example: 60b9f1234567890123456789
 *                         text:
 *                           type: string
 *                           example: "This is a clean and safe test post."
 *                         submittedBy:
 *                           type: object
 *                         status:
 *                           type: string
 *                           example: pending
 *                     moderationResult:
 *                       type: string
 *                       nullable: true
 *                       example: null
 *                 warning:
 *                   type: string
 *                   example: AI moderation service unavailable; content saved for manual review.
 *       400:
 *         description: Validation failed (e.g. empty content or exceeds limits)
 *       401:
 *         description: Unauthorized token access
 *       500:
 *         description: Internal Server Error
 */
router.post('/submit', submitContentValidator, validateRequest, submitContent);

/**
 * @swagger
 * /content:
 *   get:
 *     summary: Retrieve a paginated list of submitted contents
 *     tags: [Content]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, approved, rejected, flagged]
 *         description: Filter items by moderation status
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Count of items per page
 *     responses:
 *       200:
 *         description: Content list retrieved successfully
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
 *                   example: Content list retrieved successfully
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
 *                       example: 45
 *                     totalPages:
 *                       type: integer
 *                       example: 3
 *       401:
 *         description: Unauthorized access token
 *       500:
 *         description: Internal Server Error
 */
router.get('/', getContentList);

/**
 * @swagger
 * /content/{id}:
 *   get:
 *     summary: Get single content details by ID
 *     tags: [Content]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The SubmittedContent ObjectId
 *     responses:
 *       200:
 *         description: Content details retrieved successfully
 *       401:
 *         description: Unauthorized token access
 *       404:
 *         description: Content not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: Submitted content not found
 *       500:
 *         description: Internal server error
 */
router.get('/:id', idParamValidator, validateRequest, getContentById);

/**
 * @swagger
 * /content/{id}/status:
 *   patch:
 *     summary: Update moderation status manually (Admin Only)
 *     tags: [Content]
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
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [pending, approved, rejected, flagged]
 *                 example: approved
 *               notes:
 *                 type: string
 *                 maxLength: 1000
 *                 example: "Validated post. Removing auto-flagged label."
 *     responses:
 *       200:
 *         description: Content status updated and ReviewLog created successfully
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
 *                   example: Content status updated successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     content:
 *                       type: object
 *                     reviewLog:
 *                       type: object
 *       400:
 *         description: Invalid status or validation failure
 *       401:
 *         description: Unauthorized token access
 *       403:
 *         description: Access forbidden for non-admins
 *       404:
 *         description: Content ID not found
 *       500:
 *         description: Internal Server Error
 */
router.patch('/:id/status', restrictTo('admin'), updateStatusValidator, validateRequest, updateContentStatus);

module.exports = router;
