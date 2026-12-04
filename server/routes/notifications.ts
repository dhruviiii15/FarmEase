import { Router, type NextFunction, type Request, type Response } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { requireDatabase } from '../middleware/requireDatabase.ts';
import { Notification } from '../models/index.ts';
import { parseObjectId, parsePagination } from '../utils/validation.ts';

function serializeNotification(doc: {
  _id: { toString(): string };
  title: string;
  body: string;
  type: string;
  read: boolean;
  relatedModel: string | null;
  relatedId: { toString(): string } | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: doc._id.toString(),
    title: doc.title,
    body: doc.body,
    type: doc.type,
    read: doc.read,
    relatedModel: doc.relatedModel,
    relatedId: doc.relatedId ? doc.relatedId.toString() : null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export const notificationsRouter = Router();

notificationsRouter.get(
  '/',
  requireAuth,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const { page, limit, skip } = parsePagination(
        req.query as Record<string, unknown>,
        20,
        50
      );

      const filter = { user: authUser._id };
      const [total, unreadCount, docs] = await Promise.all([
        Notification.countDocuments(filter),
        Notification.countDocuments({ user: authUser._id, read: false }),
        Notification.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
      ]);

      res.json({
        items: docs.map((doc) => serializeNotification(doc as never)),
        unreadCount,
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      });
    } catch (err) {
      next(err);
    }
  }
);

notificationsRouter.patch(
  '/read-all',
  requireAuth,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;

      const result = await Notification.updateMany(
        { user: authUser._id, read: false },
        { $set: { read: true } }
      );

      res.json({
        ok: true,
        modifiedCount: result.modifiedCount,
      });
    } catch (err) {
      next(err);
    }
  }
);

notificationsRouter.patch(
  '/:id/read',
  requireAuth,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const notificationId = parseObjectId(req.params.id, 'notification ID');

      const notification = await Notification.findById(notificationId);
      if (!notification) {
        throw new AppError('Notification not found.', 404, 'NOT_FOUND');
      }

      if (!notification.user.equals(authUser._id)) {
        throw new AppError(
          'Forbidden: you can only modify your own notifications.',
          403,
          'FORBIDDEN'
        );
      }

      if (!notification.read) {
        notification.read = true;
        await notification.save();
      }

      res.json({
        notification: serializeNotification(notification as never),
      });
    } catch (err) {
      next(err);
    }
  }
);
