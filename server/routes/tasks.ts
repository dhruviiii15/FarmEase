import { Router, type NextFunction, type Request, type Response } from 'express';
import { type Types } from 'mongoose';
import {
  optionalAuth,
  requireAuth,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { requireDatabase } from '../middleware/requireDatabase.ts';
import {
  FarmingTask,
  Notification,
  TASK_CATEGORIES,
  TASK_STATUSES,
  TaskApplication,
  type TaskApplicationStatus,
  type TaskCategory,
  type TaskStatus,
} from '../models/index.ts';
import { isValidIsoDate, todayIstIso } from '../utils/dates.ts';
import {
  asBodyObject,
  parseObjectId,
  parsePagination,
  validateIntegerRange,
  validateNumberRange,
  validateOptionalString,
  validateRequiredString,
} from '../utils/validation.ts';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function validateTaskCategory(raw: unknown): TaskCategory {
  if (
    typeof raw !== 'string' ||
    !(TASK_CATEGORIES as readonly string[]).includes(raw)
  ) {
    throw new AppError(
      `Category must be one of: ${TASK_CATEGORIES.join(', ')}.`,
      400,
      'VALIDATION_ERROR'
    );
  }
  return raw as TaskCategory;
}

function validateTaskStatus(raw: unknown): TaskStatus {
  if (
    typeof raw !== 'string' ||
    !(TASK_STATUSES as readonly string[]).includes(raw)
  ) {
    throw new AppError(
      `Status must be one of: ${TASK_STATUSES.join(', ')}.`,
      400,
      'VALIDATION_ERROR'
    );
  }
  return raw as TaskStatus;
}

function validateWorkDate(
  raw: unknown,
  options: { allowExistingPastDate?: string } = {}
): string {
  if (typeof raw !== 'string' || !isValidIsoDate(raw.trim())) {
    throw new AppError(
      'Work date must be a valid YYYY-MM-DD calendar date.',
      400,
      'VALIDATION_ERROR'
    );
  }
  const iso = raw.trim();
  if (options.allowExistingPastDate === iso) {
    return iso;
  }
  if (iso < todayIstIso()) {
    throw new AppError(
      'Work date cannot be in the past (Asia/Kolkata).',
      400,
      'VALIDATION_ERROR'
    );
  }
  return iso;
}

function serializeTask(
  doc: {
    _id: Types.ObjectId;
    title: string;
    description: string;
    category: TaskCategory;
    location: string;
    wage: number;
    workDate: string;
    postedDate: string;
    duration: string;
    workersNeeded: number;
    contactName: string;
    contactPhone: string;
    owner: Types.ObjectId;
    status: TaskStatus;
    applicantsCount: number;
    createdAt: Date;
    updatedAt: Date;
  },
  options: {
    viewerId?: Types.ObjectId;
    isAdmin?: boolean;
    applicationStatus?: TaskApplicationStatus | null;
  }
) {
  const isOwner = Boolean(options.viewerId && doc.owner.equals(options.viewerId));
  const applied =
    options.applicationStatus === 'applied' ||
    options.applicationStatus === 'accepted';
  const canViewContact = Boolean(isOwner || options.isAdmin || applied);

  return {
    id: doc._id.toString(),
    title: doc.title,
    description: doc.description,
    category: doc.category,
    location: doc.location,
    wage: doc.wage,
    workDate: doc.workDate,
    postedDate: doc.postedDate,
    duration: doc.duration,
    workersNeeded: doc.workersNeeded,
    ownerId: doc.owner.toString(),
    status: doc.status,
    applicantsCount: doc.applicantsCount,
    applied,
    applicationStatus: options.applicationStatus ?? null,
    canViewContact,
    contactName: canViewContact ? doc.contactName : null,
    contactPhone: canViewContact ? doc.contactPhone : null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export const tasksRouter = Router();

tasksRouter.get(
  '/',
  optionalAuth,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser;
      const { page, limit, skip } = parsePagination(
        req.query as Record<string, unknown>,
        12,
        50
      );

      const filter: Record<string, unknown> = {};

      if (req.query.mine === 'true') {
        if (!authUser) {
          throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
        }
        filter.owner = authUser._id;
      }

      const searchRaw =
        typeof req.query.search === 'string'
          ? req.query.search.trim()
          : typeof req.query.q === 'string'
            ? req.query.q.trim()
            : '';

      if (searchRaw) {
        const regex = new RegExp(escapeRegex(searchRaw), 'i');
        filter.$or = [
          { title: regex },
          { description: regex },
          { location: regex },
        ];
      }

      if (
        typeof req.query.category === 'string' &&
        req.query.category.trim() !== '' &&
        req.query.category.trim() !== 'All'
      ) {
        filter.category = validateTaskCategory(req.query.category.trim());
      }

      if (typeof req.query.location === 'string' && req.query.location.trim()) {
        filter.location = new RegExp(escapeRegex(req.query.location.trim()), 'i');
      }

      if (
        typeof req.query.status === 'string' &&
        req.query.status.trim() !== '' &&
        req.query.status.trim() !== 'all'
      ) {
        filter.status = validateTaskStatus(req.query.status.trim());
      }

      const [total, docs] = await Promise.all([
        FarmingTask.countDocuments(filter),
        FarmingTask.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
      ]);

      const appStatusByTask = new Map<string, TaskApplicationStatus>();
      if (authUser && docs.length > 0) {
        const apps = await TaskApplication.find({
          task: { $in: docs.map((d) => d._id) },
          applicant: authUser._id,
        })
          .select('task status')
          .lean();
        for (const app of apps) {
          appStatusByTask.set(app.task.toString(), app.status);
        }
      }

      const isAdmin = Boolean(authUser?.roles.includes('admin'));
      const items = docs.map((doc) =>
        serializeTask(doc as never, {
          viewerId: authUser?._id,
          isAdmin,
          applicationStatus: appStatusByTask.get(doc._id.toString()) ?? null,
        })
      );

      res.json({
        items,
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

tasksRouter.get(
  '/mine',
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

      const filter = { owner: authUser._id };
      const [total, docs] = await Promise.all([
        FarmingTask.countDocuments(filter),
        FarmingTask.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      ]);

      const items = docs.map((doc) =>
        serializeTask(doc as never, {
          viewerId: authUser._id,
          isAdmin: authUser.roles.includes('admin'),
          applicationStatus: null,
        })
      );

      res.json({
        items,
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

tasksRouter.get(
  '/applications/mine',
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

      const filter = { applicant: authUser._id };
      const [total, apps] = await Promise.all([
        TaskApplication.countDocuments(filter),
        TaskApplication.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate('task')
          .lean(),
      ]);

      const items = apps
        .filter((app) => Boolean(app.task))
        .map((app) => ({
          id: app._id.toString(),
          status: app.status,
          message: app.message,
          appliedAt: app.createdAt,
          task: serializeTask(app.task as never, {
            viewerId: authUser._id,
            isAdmin: authUser.roles.includes('admin'),
            applicationStatus: app.status,
          }),
        }));

      res.json({
        items,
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

tasksRouter.get(
  '/:id',
  optionalAuth,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser;
      const taskId = parseObjectId(req.params.id, 'task ID');

      const doc = await FarmingTask.findById(taskId).lean();
      if (!doc) {
        throw new AppError('Farming task not found.', 404, 'NOT_FOUND');
      }

      let applicationStatus: TaskApplicationStatus | null = null;
      if (authUser) {
        const app = await TaskApplication.findOne({
          task: taskId,
          applicant: authUser._id,
        })
          .select('status')
          .lean();
        applicationStatus = app?.status ?? null;
      }

      res.json({
        task: serializeTask(doc as never, {
          viewerId: authUser?._id,
          isAdmin: Boolean(authUser?.roles.includes('admin')),
          applicationStatus,
        }),
      });
    } catch (err) {
      next(err);
    }
  }
);

tasksRouter.post(
  '/',
  requireAuth,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const body = asBodyObject(req.body);

      const title = validateRequiredString(body.title, 3, 140, 'Task title');
      const description = validateRequiredString(
        body.description,
        10,
        3000,
        'Task description'
      );
      const category = validateTaskCategory(body.category);
      const location = validateRequiredString(body.location, 2, 120, 'Location');
      const wage = validateNumberRange(body.wage, 1, 100000, 'Wage/budget');
      const workDate = validateWorkDate(body.workDate);
      const duration = validateRequiredString(body.duration, 1, 60, 'Duration');
      const workersNeeded = validateIntegerRange(
        body.workersNeeded,
        1,
        500,
        'Workers needed'
      );
      const contactName = validateRequiredString(
        body.contactName ?? authUser.fullName,
        2,
        100,
        'Contact name'
      );
      const contactPhone = validateRequiredString(
        body.contactPhone ?? authUser.phone,
        5,
        30,
        'Contact phone'
      );

      const created = await FarmingTask.create({
        title,
        description,
        category,
        location,
        wage,
        workDate,
        postedDate: todayIstIso(),
        duration,
        workersNeeded,
        contactName,
        contactPhone,
        owner: authUser._id,
        status: 'open',
        applicantsCount: 0,
      });

      res.status(201).json({
        task: serializeTask(created.toObject() as never, {
          viewerId: authUser._id,
          isAdmin: authUser.roles.includes('admin'),
          applicationStatus: null,
        }),
      });
    } catch (err) {
      next(err);
    }
  }
);

tasksRouter.patch(
  '/:id',
  requireAuth,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const taskId = parseObjectId(req.params.id, 'task ID');
      const body = asBodyObject(req.body);

      const task = await FarmingTask.findById(taskId);
      if (!task) {
        throw new AppError('Farming task not found.', 404, 'NOT_FOUND');
      }

      const isAdmin = authUser.roles.includes('admin');
      if (!isAdmin && !task.owner.equals(authUser._id)) {
        throw new AppError(
          'Forbidden: you can only modify your own farming tasks.',
          403,
          'FORBIDDEN'
        );
      }

      for (const protectedField of [
        'owner',
        'postedDate',
        'applicantsCount',
        'seedKey',
      ]) {
        if (protectedField in body && !isAdmin) {
          throw new AppError(
            `Forbidden: field "${protectedField}" cannot be modified.`,
            403,
            'FORBIDDEN'
          );
        }
      }

      if (body.title !== undefined) {
        task.title = validateRequiredString(body.title, 3, 140, 'Task title');
      }
      if (body.description !== undefined) {
        task.description = validateRequiredString(
          body.description,
          10,
          3000,
          'Task description'
        );
      }
      if (body.category !== undefined) {
        task.category = validateTaskCategory(body.category);
      }
      if (body.location !== undefined) {
        task.location = validateRequiredString(body.location, 2, 120, 'Location');
      }
      if (body.wage !== undefined) {
        task.wage = validateNumberRange(body.wage, 1, 100000, 'Wage/budget');
      }
      if (body.workDate !== undefined) {
        task.workDate = validateWorkDate(body.workDate, {
          allowExistingPastDate: task.workDate,
        });
      }
      if (body.duration !== undefined) {
        task.duration = validateRequiredString(body.duration, 1, 60, 'Duration');
      }
      if (body.workersNeeded !== undefined) {
        task.workersNeeded = validateIntegerRange(
          body.workersNeeded,
          1,
          500,
          'Workers needed'
        );
      }
      if (body.contactName !== undefined) {
        task.contactName = validateRequiredString(
          body.contactName,
          2,
          100,
          'Contact name'
        );
      }
      if (body.contactPhone !== undefined) {
        task.contactPhone = validateRequiredString(
          body.contactPhone,
          5,
          30,
          'Contact phone'
        );
      }
      if (body.status !== undefined) {
        task.status = validateTaskStatus(body.status);
      }

      await task.save();

      res.json({
        task: serializeTask(task.toObject() as never, {
          viewerId: authUser._id,
          isAdmin,
          applicationStatus: null,
        }),
      });
    } catch (err) {
      next(err);
    }
  }
);

tasksRouter.delete(
  '/:id',
  requireAuth,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const taskId = parseObjectId(req.params.id, 'task ID');

      const task = await FarmingTask.findById(taskId);
      if (!task) {
        throw new AppError('Farming task not found.', 404, 'NOT_FOUND');
      }

      const isAdmin = authUser.roles.includes('admin');
      if (!isAdmin && !task.owner.equals(authUser._id)) {
        throw new AppError(
          'Forbidden: you can only delete your own farming tasks.',
          403,
          'FORBIDDEN'
        );
      }

      await Promise.all([
        TaskApplication.deleteMany({ task: task._id }),
        FarmingTask.deleteOne({ _id: task._id }),
      ]);

      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

tasksRouter.post(
  '/:id/apply',
  requireAuth,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const taskId = parseObjectId(req.params.id, 'task ID');
      const body =
        req.body && typeof req.body === 'object' ? asBodyObject(req.body) : {};
      const message =
        validateOptionalString(body.message, 1000, 'Application message') ?? '';

      const task = await FarmingTask.findById(taskId);
      if (!task) {
        throw new AppError('Farming task not found.', 404, 'NOT_FOUND');
      }

      if (task.owner.equals(authUser._id)) {
        throw new AppError(
          'You cannot apply to your own farming task.',
          400,
          'SELF_APPLICATION'
        );
      }

      if (task.status !== 'open') {
        throw new AppError(
          'This task is no longer accepting applications.',
          409,
          'TASK_NOT_OPEN'
        );
      }

      const existingApplication = await TaskApplication.findOne({
        task: task._id,
        applicant: authUser._id,
      });

      let application;
      if (existingApplication) {
        if (existingApplication.status === 'withdrawn') {
          existingApplication.status = 'applied';
          existingApplication.message = message;
          application = await existingApplication.save();
        } else if (existingApplication.status === 'rejected') {
          throw new AppError(
            'Your previous application for this task was not selected.',
            409,
            'APPLICATION_REJECTED'
          );
        } else {
          throw new AppError(
            'You have already applied to this task.',
            409,
            'DUPLICATE_APPLICATION'
          );
        }
      } else {
        try {
          application = await TaskApplication.create({
            task: task._id,
            applicant: authUser._id,
            message,
            status: 'applied',
          });
        } catch (err) {
          const dup = err as { code?: number };
          if (dup?.code === 11000) {
            throw new AppError(
              'You have already applied to this task.',
              409,
              'DUPLICATE_APPLICATION'
            );
          }
          throw err;
        }
      }

      const updatedTask = await FarmingTask.findByIdAndUpdate(
        task._id,
        { $inc: { applicantsCount: 1 } },
        { new: true }
      ).lean();

      await Notification.create({
        user: task.owner,
        title: 'New task application',
        body: `${authUser.fullName} applied to "${task.title}".`,
        type: 'task',
        relatedModel: 'FarmingTask',
        relatedId: task._id,
      });

      res.status(201).json({
        application: {
          id: application._id.toString(),
          taskId: task._id.toString(),
          applicantId: authUser._id.toString(),
          message: application.message,
          status: application.status,
          createdAt: application.createdAt,
        },
        task: serializeTask((updatedTask ?? task.toObject()) as never, {
          viewerId: authUser._id,
          isAdmin: authUser.roles.includes('admin'),
          applicationStatus: 'applied',
        }),
      });
    } catch (err) {
      next(err);
    }
  }
);

tasksRouter.get(
  '/:id/applications',
  requireAuth,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const taskId = parseObjectId(req.params.id, 'task ID');

      const task = await FarmingTask.findById(taskId).select('owner title').lean();
      if (!task) {
        throw new AppError('Farming task not found.', 404, 'NOT_FOUND');
      }

      const isAdmin = authUser.roles.includes('admin');
      if (!isAdmin && !task.owner.equals(authUser._id)) {
        throw new AppError(
          'Forbidden: only the task owner can view task applicants.',
          403,
          'FORBIDDEN'
        );
      }

      const applications = await TaskApplication.find({ task: taskId })
        .sort({ createdAt: -1 })
        .populate('applicant', 'fullName phone location farmName bio rating reviewCount')
        .lean();

      res.json({
        items: applications.map((app) => ({
          id: app._id.toString(),
          taskId: app.task.toString(),
          status: app.status,
          message: app.message,
          createdAt: app.createdAt,
          applicant: app.applicant,
        })),
      });
    } catch (err) {
      next(err);
    }
  }
);

tasksRouter.patch(
  '/:id/applications/:applicationId',
  requireAuth,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const taskId = parseObjectId(req.params.id, 'task ID');
      const applicationId = parseObjectId(req.params.applicationId, 'application ID');
      const body = asBodyObject(req.body);

      const nextStatus = body.status;
      if (
        nextStatus !== 'accepted' &&
        nextStatus !== 'rejected' &&
        nextStatus !== 'withdrawn'
      ) {
        throw new AppError(
          'Application status must be "accepted", "rejected", or "withdrawn".',
          400,
          'VALIDATION_ERROR'
        );
      }

      const [task, application] = await Promise.all([
        FarmingTask.findById(taskId),
        TaskApplication.findOne({ _id: applicationId, task: taskId }),
      ]);

      if (!task || !application) {
        throw new AppError('Task application not found.', 404, 'NOT_FOUND');
      }

      const isAdmin = authUser.roles.includes('admin');
      const isTaskOwner = task.owner.equals(authUser._id);
      const isApplicant = application.applicant.equals(authUser._id);

      if (nextStatus === 'withdrawn') {
        if (!isApplicant && !isAdmin) {
          throw new AppError(
            'Forbidden: only the applicant can withdraw their application.',
            403,
            'FORBIDDEN'
          );
        }
        if (application.status !== 'applied') {
          throw new AppError(
            'Only pending ("applied") applications can be withdrawn.',
            409,
            'INVALID_TRANSITION'
          );
        }
        application.status = 'withdrawn';
        await application.save();
        await FarmingTask.updateOne(
          { _id: task._id, applicantsCount: { $gt: 0 } },
          { $inc: { applicantsCount: -1 } }
        );
      } else {
        if (!isTaskOwner && !isAdmin) {
          throw new AppError(
            'Forbidden: only the task owner can accept or reject applications.',
            403,
            'FORBIDDEN'
          );
        }
        if (application.status !== 'applied') {
          throw new AppError(
            'Only pending ("applied") applications can be reviewed.',
            409,
            'INVALID_TRANSITION'
          );
        }
        application.status = nextStatus;
        await application.save();

        await Notification.create({
          user: application.applicant,
          title:
            nextStatus === 'accepted'
              ? 'Task application accepted'
              : 'Task application update',
          body:
            nextStatus === 'accepted'
              ? `Your application for "${task.title}" was accepted.`
              : `Your application for "${task.title}" was not selected.`,
          type: 'task',
          relatedModel: 'FarmingTask',
          relatedId: task._id,
        });
      }

      res.json({
        application: {
          id: application._id.toString(),
          taskId: application.task.toString(),
          applicantId: application.applicant.toString(),
          status: application.status,
          message: application.message,
          updatedAt: application.updatedAt,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);
