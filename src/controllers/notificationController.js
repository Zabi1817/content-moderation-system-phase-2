const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Retrieve paginated notifications for the authenticated user
 * GET /api/notifications
 */
const getNotifications = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const skip = (page - 1) * limit;

  const filter = { recipient: req.user.id };

  if (req.query.isRead !== undefined) {
    filter.isRead = req.query.isRead === 'true';
  }

  const total = await Notification.countDocuments(filter);
  const totalPages = Math.ceil(total / limit);

  const items = await Notification.find(filter)
    .populate('relatedContent', 'text status')
    .populate('relatedUser', 'username email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  // Compute total unread count regardless of pagination or read filter
  const unreadCount = await Notification.countDocuments({
    recipient: req.user.id,
    isRead: false,
  });

  res.status(200).json(
    new ApiResponse(
      200,
      {
        items,
        page,
        limit,
        total,
        totalPages,
        unreadCount,
      },
      'Notifications retrieved successfully'
    )
  );
});

/**
 * Mark a single notification as read
 * PATCH /api/notifications/:id/read
 */
const markAsRead = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const notification = await Notification.findById(id);

  if (!notification) {
    throw new ApiError(404, 'Notification not found');
  }

  // Authorize: check if the notification recipient matches the requesting user ID
  if (notification.recipient.toString() !== req.user.id) {
    throw new ApiError(
      403,
      "User is not authorized to access or modify this notification."
    );
  }

  notification.isRead = true;
  await notification.save();

  res.status(200).json(
    new ApiResponse(
      200,
      { notification },
      'Notification marked as read successfully'
    )
  );
});

/**
 * Mark all unread notifications of the user as read in bulk
 * PATCH /api/notifications/read-all
 */
const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { recipient: req.user.id, isRead: false },
    { isRead: true }
  );

  res.status(200).json(
    new ApiResponse(
      200,
      { modifiedCount: result.modifiedCount },
      'All notifications marked as read successfully'
    )
  );
});

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
};
