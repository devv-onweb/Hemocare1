import { Response } from 'express';
import { AuthenticatedRequest } from '../types/auth.types.js';
import prisma from '../config/db.js';

/**
 * Controller: Get all notifications for logged-in user
 * Route: GET /api/patient/notifications or /api/user/notifications
 */
export const getUserNotifications = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const notifications = await prisma.notification.findMany({
      where: { patientId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });

    const unreadCount = notifications.filter((n) => !n.readAt).length;

    // Map to normalized structure with read_at and created_at aliases for frontend compatibility
    const formatted = notifications.map((n) => ({
      ...n,
      user_id: n.patientId,
      read_at: n.readAt ? n.readAt.toISOString() : null,
      scheduled_at: n.scheduledAt ? n.scheduledAt.toISOString() : null,
      created_at: n.createdAt.toISOString(),
      updated_at: n.updatedAt.toISOString(),
    }));

    res.status(200).json({
      success: true,
      unreadCount,
      count: formatted.length,
      notifications: formatted,
    });
  } catch (error) {
    console.error('Error in getUserNotifications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve notifications.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Controller: Mark single notification as read
 * Route: PATCH /api/patient/notifications/:id/read
 */
export const markNotificationAsRead = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { id } = req.params;

    const notification = await prisma.notification.updateMany({
      where: { id, patientId: req.user.id },
      data: { readAt: new Date() },
    });

    res.status(200).json({
      success: true,
      message: 'Notification marked as read.',
      updated: notification.count > 0,
    });
  } catch (error) {
    console.error('Error in markNotificationAsRead:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update notification.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Controller: Mark all notifications as read
 * Route: PATCH /api/patient/notifications/read-all
 */
export const markAllNotificationsAsRead = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    await prisma.notification.updateMany({
      where: { patientId: req.user.id, readAt: null },
      data: { readAt: new Date() },
    });

    res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
    });
  } catch (error) {
    console.error('Error in markAllNotificationsAsRead:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update notifications.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Controller: Delete single notification
 * Route: DELETE /api/patient/notifications/:id
 */
export const deleteNotification = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { id } = req.params;

    await prisma.notification.deleteMany({
      where: { id, patientId: req.user.id },
    });

    res.status(200).json({
      success: true,
      message: 'Notification deleted.',
    });
  } catch (error) {
    console.error('Error in deleteNotification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete notification.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Controller: Clear all notifications for user
 * Route: DELETE /api/patient/notifications
 */
export const clearAllNotifications = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    await prisma.notification.deleteMany({
      where: { patientId: req.user.id },
    });

    res.status(200).json({
      success: true,
      message: 'All notifications cleared.',
    });
  } catch (error) {
    console.error('Error in clearAllNotifications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to clear notifications.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Controller: Manually trigger a fresh health tip notification
 * Route: POST /api/patient/notifications/tip
 */
export const generateHealthTip = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const tips = [
      {
        title: 'Daily Iron & Erythrocyte Health',
        message: 'Consuming vitamin C-rich fruits alongside iron-rich legumes increases non-heme iron absorption by up to 67%, bolstering your RBC production.',
      },
      {
        title: 'Hydration & Blood Viscosity Tip',
        message: 'Drinking at least 2.5–3 liters of water daily supports optimal plasma volume and cardiovascular circulation.',
      },
      {
        title: 'Platelet Function & Diet',
        message: 'Antioxidant-rich berries, spinach, and omega-3 fatty acids help maintain healthy platelet aggregation without vascular inflammation.',
      },
      {
        title: 'Immune Vitality with Vitamin D3',
        message: 'Regular morning sunlight and fortified dairy support bone mineral density and natural immune response.',
      },
    ];

    const randomTip = tips[Math.floor(Math.random() * tips.length)];

    const notification = await prisma.notification.create({
      data: {
        patientId: req.user.id,
        type: 'health_tip',
        title: randomTip.title,
        message: randomTip.message,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Fresh health tip generated.',
      notification: {
        ...notification,
        user_id: notification.patientId,
        read_at: notification.readAt ? notification.readAt.toISOString() : null,
        scheduled_at: notification.scheduledAt ? notification.scheduledAt.toISOString() : null,
        created_at: notification.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Error in generateHealthTip:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate health tip.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
