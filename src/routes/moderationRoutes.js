const express = require('express');
const { getModerationResults } = require('../controllers/moderationController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Moderation statistics query route requires authentication (admin or moderator)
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

module.exports = router;
