const express = require('express');
const {
  getNotifications,
  markAsRead,
  markAllAsRead
} = require('../controllers/notificationController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// All notification endpoints require authentication
router.use(authMiddleware);

/**
 * @swagger
 * /notifications:
 *   get:
 *     summary: Retrieve paginated notifications for the authenticated user
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *         description: Maximum number of notifications returned per page
 *       - in: query
 *         name: isRead
 *         schema:
 *           type: boolean
 *         description: Filter by read status (true for read, false for unread)
 *     responses:
 *       200:
 *         description: Notifications list retrieved successfully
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
 *                   example: Notifications retrieved successfully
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
 *                             example: 60b9f1234567890123456795
 *                           recipient:
 *                             type: string
 *                             example: 60b9f1234567890123456781
 *                           type:
 *                             type: string
 *                             example: HIGH_RISK_DETECTION
 *                           title:
 *                             type: string
 *                             example: High Risk Content Detected
 *                           message:
 *                             type: string
 *                             example: High risk content detected (Content ID: 60b9f1234567890123456789).
 *                           relatedContent:
 *                             type: object
 *                             nullable: true
 *                           relatedUser:
 *                             type: object
 *                             nullable: true
 *                           isRead:
 *                             type: boolean
 *                             example: false
 *                           emailSent:
 *                             type: boolean
 *                             example: false
 *                           createdAt:
 *                             type: string
 *                             format: date-time
 *                             example: "2026-06-30T14:30:00.000Z"
 *                     page:
 *                       type: integer
 *                       example: 1
 *                     limit:
 *                       type: integer
 *                       example: 20
 *                     total:
 *                       type: integer
 *                       example: 5
 *                     totalPages:
 *                       type: integer
 *                       example: 1
 *                     unreadCount:
 *                       type: integer
 *                       example: 3
 *       401:
 *         description: Unauthorized token access
 *       500:
 *         description: Internal Server Error
 */
router.get('/', getNotifications);

/**
 * @swagger
 * /notifications/read-all:
 *   patch:
 *     summary: Bulk mark all unread notifications of the user as read
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Bulk marking completed successfully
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
 *                   example: All notifications marked as read successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     modifiedCount:
 *                       type: integer
 *                       example: 3
 *       401:
 *         description: Unauthorized token access
 *       500:
 *         description: Internal Server Error
 */
router.patch('/read-all', markAllAsRead);

/**
 * @swagger
 * /notifications/{id}/read:
 *   patch:
 *     summary: Mark a single notification as read
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The Notification ObjectId
 *     responses:
 *       200:
 *         description: Notification updated successfully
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
 *                   example: Notification marked as read successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     notification:
 *                       type: object
 *       401:
 *         description: Unauthorized token access
 *       403:
 *         description: Access forbidden because the notification belongs to another user
 *       404:
 *         description: Notification not found
 *       500:
 *         description: Internal Server Error
 */
router.patch('/:id/read', markAsRead);

module.exports = router;
