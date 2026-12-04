import { Router, type NextFunction, type Request, type Response } from 'express';
import { type Types } from 'mongoose';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.ts';
import {
  optionalAuth,
  requireAuth,
  requireRole,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { requireDatabase } from '../middleware/requireDatabase.ts';
import {
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_STATUSES,
  Equipment,
  Notification,
  RentalRequest,
  SavedEquipment,
  type EquipmentCategory,
  type EquipmentStatus,
  type IEquipmentImage,
  type UserDocument,
} from '../models/index.ts';
import {
  addDaysIso,
  calculateHalfOpenRentalSpan,
  parseIsoDateUtcMidnight,
  todayIstIso,
} from '../utils/dates.ts';
import {
  asBodyObject,
  parseObjectId,
  parsePagination,
  validateIntegerRange,
  validateNumberRange,
  validateRequiredString,
} from '../utils/validation.ts';

const HTTP_URL_RE = /^https?:\/\/.+/i;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface PopulatedOwner {
  _id: Types.ObjectId;
  fullName: string;
  location: string;
  farmName: string;
  phone?: string;
  rating: number | null;
  reviewCount: number;
  joinedYear: number;
}

function serializeEquipment(
  doc: {
    _id: Types.ObjectId;
    name: string;
    category: EquipmentCategory;
    description: string;
    pricePerDay: number;
    location: string;
    availability: EquipmentStatus;
    images: IEquipmentImage[];
    owner: PopulatedOwner | Types.ObjectId;
    rating: number | null;
    reviewCount: number;
    year: number;
    postedDate: string;
    popular: boolean;
    bookingVersion: number;
    createdAt: Date;
    updatedAt: Date;
  },
  options: {
    includeOwnerPhone: boolean;
    isBookedToday?: boolean;
    availableForRequestedDates?: boolean;
    bookedRanges?: Array<{ startDate: string; endDate: string }>;
  }
) {
  const ownerObj =
    doc.owner && typeof doc.owner === 'object' && 'fullName' in doc.owner
      ? (doc.owner as PopulatedOwner)
      : null;

  return {
    id: doc._id.toString(),
    name: doc.name,
    category: doc.category,
    description: doc.description,
    pricePerDay: doc.pricePerDay,
    location: doc.location,
    availability: doc.availability,
    images: doc.images.map((img) => ({
      url: img.url,
      publicId: img.publicId ?? null,
    })),
    owner: ownerObj
      ? {
          id: ownerObj._id.toString(),
          name: ownerObj.fullName,
          location: ownerObj.location,
          farmName: ownerObj.farmName,
          ...(options.includeOwnerPhone && ownerObj.phone
            ? { phone: ownerObj.phone }
            : {}),
          rating: ownerObj.rating ?? null,
          reviews: ownerObj.reviewCount ?? 0,
          joinedYear: ownerObj.joinedYear,
        }
      : {
          id: String(doc.owner),
        },
    rating: doc.rating ?? null,
    reviews: doc.reviewCount ?? 0,
    year: doc.year,
    postedDate: doc.postedDate,
    popular: doc.popular,
    bookingVersion: doc.bookingVersion,
    ...(options.isBookedToday !== undefined
      ? { isBookedToday: options.isBookedToday }
      : {}),
    ...(options.availableForRequestedDates !== undefined
      ? { availableForRequestedDates: options.availableForRequestedDates }
      : {}),
    ...(options.bookedRanges !== undefined
      ? { bookedRanges: options.bookedRanges }
      : {}),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function parseEquipmentImagesInput(
  raw: unknown,
  user: UserDocument
): IEquipmentImage[] {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 3) {
    throw new AppError(
      'Equipment must include between 1 and 3 images.',
      400,
      'VALIDATION_ERROR'
    );
  }

  const isAdmin = user.roles.includes('admin');
  const ownerPrefix = `farmease/equipment/${user._id.toString()}/`;

  return raw.map((entry, idx) => {
    let url: string;
    let publicId: string | null = null;

    if (typeof entry === 'string') {
      url = entry.trim();
    } else if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      const obj = entry as Record<string, unknown>;
      if (typeof obj.url !== 'string') {
        throw new AppError(
          `Image #${idx + 1} must include a valid url.`,
          400,
          'VALIDATION_ERROR'
        );
      }
      url = obj.url.trim();
      if (obj.publicId !== undefined && obj.publicId !== null && obj.publicId !== '') {
        if (typeof obj.publicId !== 'string') {
          throw new AppError(
            `Image #${idx + 1} has an invalid publicId.`,
            400,
            'VALIDATION_ERROR'
          );
        }
        publicId = obj.publicId.trim();
        if (publicId.includes('..') || (!isAdmin && !publicId.startsWith(ownerPrefix))) {
          throw new AppError(
            'Forbidden: image publicId does not belong to the authenticated owner.',
            403,
            'FORBIDDEN'
          );
        }
      }
    } else {
      throw new AppError(
        `Image #${idx + 1} has an invalid format.`,
        400,
        'VALIDATION_ERROR'
      );
    }

    if (!HTTP_URL_RE.test(url)) {
      throw new AppError(
        `Image #${idx + 1} URL must start with http:// or https://.`,
        400,
        'VALIDATION_ERROR'
      );
    }

    return { url, publicId };
  });
}

function validateCategory(raw: unknown): EquipmentCategory {
  if (
    typeof raw !== 'string' ||
    !(EQUIPMENT_CATEGORIES as readonly string[]).includes(raw)
  ) {
    throw new AppError(
      `Category must be one of: ${EQUIPMENT_CATEGORIES.join(', ')}.`,
      400,
      'VALIDATION_ERROR'
    );
  }
  return raw as EquipmentCategory;
}

function validateAvailability(raw: unknown): EquipmentStatus {
  if (
    typeof raw !== 'string' ||
    !(EQUIPMENT_STATUSES as readonly string[]).includes(raw)
  ) {
    throw new AppError(
      `Availability must be one of: ${EQUIPMENT_STATUSES.join(', ')}.`,
      400,
      'VALIDATION_ERROR'
    );
  }
  return raw as EquipmentStatus;
}

export const equipmentRouter = Router();

equipmentRouter.get(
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
      const searchRaw =
        typeof req.query.search === 'string'
          ? req.query.search.trim()
          : typeof req.query.q === 'string'
            ? req.query.q.trim()
            : '';

      if (searchRaw) {
        const regex = new RegExp(escapeRegex(searchRaw), 'i');
        filter.$or = [
          { name: regex },
          { description: regex },
          { location: regex },
        ];
      }

      if (
        typeof req.query.category === 'string' &&
        req.query.category.trim() !== '' &&
        req.query.category.trim() !== 'All'
      ) {
        filter.category = validateCategory(req.query.category.trim());
      }

      if (typeof req.query.location === 'string' && req.query.location.trim()) {
        filter.location = new RegExp(escapeRegex(req.query.location.trim()), 'i');
      }

      if (
        typeof req.query.availability === 'string' &&
        req.query.availability.trim() !== '' &&
        req.query.availability.trim() !== 'all'
      ) {
        filter.availability = validateAvailability(req.query.availability.trim());
      }

      if (typeof req.query.ownerId === 'string' && req.query.ownerId.trim()) {
        filter.owner = parseObjectId(req.query.ownerId.trim(), 'owner ID');
      }

      if (req.query.popular === 'true') {
        filter.popular = true;
      }

      const minPrice =
        req.query.minPrice !== undefined
          ? validateNumberRange(req.query.minPrice, 0, 100000, 'minPrice')
          : undefined;
      const maxPrice =
        req.query.maxPrice !== undefined
          ? validateNumberRange(req.query.maxPrice, 0, 100000, 'maxPrice')
          : undefined;

      if (minPrice !== undefined || maxPrice !== undefined) {
        const priceFilter: Record<string, number> = {};
        if (minPrice !== undefined) priceFilter.$gte = minPrice;
        if (maxPrice !== undefined) priceFilter.$lte = maxPrice;
        filter.pricePerDay = priceFilter;
      }

      let requestedRange: {
        startDateUtc: Date;
        endDateExclusiveUtc: Date;
      } | null = null;

      if (req.query.startDate !== undefined || req.query.endDate !== undefined) {
        if (
          typeof req.query.startDate !== 'string' ||
          typeof req.query.endDate !== 'string'
        ) {
          throw new AppError(
            'Both startDate and endDate (YYYY-MM-DD) are required when filtering by dates.',
            400,
            'VALIDATION_ERROR'
          );
        }
        try {
          requestedRange = calculateHalfOpenRentalSpan(
            req.query.startDate.trim(),
            req.query.endDate.trim(),
            { rejectPastStart: false }
          );
        } catch (err) {
          throw new AppError(
            err instanceof Error ? err.message : 'Invalid rental date filter.',
            400,
            'VALIDATION_ERROR'
          );
        }
      }

      // When availableOnly=true with a requested range, exclude maintenance & conflicting equipment at query level
      if (requestedRange && req.query.availableOnly === 'true') {
        filter.availability = 'available';
        const overlappingIds = await RentalRequest.distinct('equipment', {
          status: 'approved',
          startDateUtc: { $lt: requestedRange.endDateExclusiveUtc },
          endDateExclusiveUtc: { $gt: requestedRange.startDateUtc },
        });
        if (overlappingIds.length > 0) {
          filter._id = { $nin: overlappingIds };
        }
      }

      const [total, docs] = await Promise.all([
        Equipment.countDocuments(filter),
        Equipment.find(filter)
          .sort({ popular: -1, createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate('owner', 'fullName location farmName phone rating reviewCount joinedYear')
          .lean(),
      ]);

      const eqIds = docs.map((d) => d._id);
      const todayIso = todayIstIso();
      const todayStartUtc = parseIsoDateUtcMidnight(todayIso);
      const todayEndUtc = parseIsoDateUtcMidnight(addDaysIso(todayIso, 1));

      const bookedTodayIds = new Set<string>();
      const bookedForRangeIds = new Set<string>();

      if (eqIds.length > 0) {
        const [todayBookings, rangeBookings] = await Promise.all([
          RentalRequest.distinct('equipment', {
            equipment: { $in: eqIds },
            status: 'approved',
            startDateUtc: { $lt: todayEndUtc },
            endDateExclusiveUtc: { $gt: todayStartUtc },
          }),
          requestedRange
            ? RentalRequest.distinct('equipment', {
                equipment: { $in: eqIds },
                status: 'approved',
                startDateUtc: { $lt: requestedRange.endDateExclusiveUtc },
                endDateExclusiveUtc: { $gt: requestedRange.startDateUtc },
              })
            : Promise.resolve([]),
        ]);

        for (const id of todayBookings) {
          bookedTodayIds.add(String(id));
        }
        for (const id of rangeBookings) {
          bookedForRangeIds.add(String(id));
        }
      }

      const items = docs.map((doc) => {
        const eqIdStr = doc._id.toString();
        const isBookedToday = bookedTodayIds.has(eqIdStr);
        const availableForRequestedDates = requestedRange
          ? doc.availability === 'available' && !bookedForRangeIds.has(eqIdStr)
          : undefined;

        return serializeEquipment(doc as never, {
          includeOwnerPhone: Boolean(authUser),
          isBookedToday,
          availableForRequestedDates,
        });
      });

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

equipmentRouter.get(
  '/mine',
  requireAuth,
  requireRole('owner', 'admin'),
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
        Equipment.countDocuments(filter),
        Equipment.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate('owner', 'fullName location farmName phone rating reviewCount joinedYear')
          .lean(),
      ]);

      const eqIds = docs.map((d) => d._id);
      const todayStartUtc = parseIsoDateUtcMidnight(todayIstIso());
      const todayEndUtc = parseIsoDateUtcMidnight(addDaysIso(todayIstIso(), 1));

      const bookedTodayIds = new Set<string>();
      if (eqIds.length > 0) {
        const activeToday = await RentalRequest.distinct('equipment', {
          equipment: { $in: eqIds },
          status: 'approved',
          startDateUtc: { $lt: todayEndUtc },
          endDateExclusiveUtc: { $gt: todayStartUtc },
        });
        for (const id of activeToday) {
          bookedTodayIds.add(String(id));
        }
      }

      const items = docs.map((doc) =>
        serializeEquipment(doc as never, {
          includeOwnerPhone: true,
          isBookedToday: bookedTodayIds.has(doc._id.toString()),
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

equipmentRouter.get(
  '/:id/booked-ranges',
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const equipmentId = parseObjectId(req.params.id, 'equipment ID');
      const equipment = await Equipment.findById(equipmentId)
        .select('availability')
        .lean();

      if (!equipment) {
        throw new AppError('Equipment listing not found.', 404, 'NOT_FOUND');
      }

      const todayStartUtc = parseIsoDateUtcMidnight(todayIstIso());
      const approvedRentals = await RentalRequest.find({
        equipment: equipmentId,
        status: 'approved',
        endDateExclusiveUtc: { $gt: todayStartUtc },
      })
        .sort({ startDateUtc: 1 })
        .select('startDate endDate -_id')
        .lean();

      res.json({
        equipmentId: equipmentId.toString(),
        availability: equipment.availability,
        bookedRanges: approvedRentals.map((r) => ({
          startDate: r.startDate,
          endDate: r.endDate,
        })),
      });
    } catch (err) {
      next(err);
    }
  }
);

equipmentRouter.get(
  '/:id',
  optionalAuth,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser;
      const equipmentId = parseObjectId(req.params.id, 'equipment ID');

      const doc = await Equipment.findById(equipmentId)
        .populate('owner', 'fullName location farmName phone rating reviewCount joinedYear')
        .lean();

      if (!doc) {
        throw new AppError('Equipment listing not found.', 404, 'NOT_FOUND');
      }

      const todayIso = todayIstIso();
      const todayStartUtc = parseIsoDateUtcMidnight(todayIso);
      const todayEndUtc = parseIsoDateUtcMidnight(addDaysIso(todayIso, 1));

      const approvedRentals = await RentalRequest.find({
        equipment: equipmentId,
        status: 'approved',
        endDateExclusiveUtc: { $gt: todayStartUtc },
      })
        .sort({ startDateUtc: 1 })
        .select('startDate endDate startDateUtc endDateExclusiveUtc')
        .lean();

      const isBookedToday = approvedRentals.some(
        (r) =>
          r.startDateUtc.getTime() < todayEndUtc.getTime() &&
          r.endDateExclusiveUtc.getTime() > todayStartUtc.getTime()
      );

      res.json({
        equipment: serializeEquipment(doc as never, {
          includeOwnerPhone: Boolean(authUser),
          isBookedToday,
          bookedRanges: approvedRentals.map((r) => ({
            startDate: r.startDate,
            endDate: r.endDate,
          })),
        }),
      });
    } catch (err) {
      next(err);
    }
  }
);

equipmentRouter.post(
  '/',
  requireAuth,
  requireRole('owner', 'admin'),
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const body = asBodyObject(req.body);

      const name = validateRequiredString(body.name, 3, 140, 'Equipment name');
      const category = validateCategory(body.category);
      const description = validateRequiredString(
        body.description,
        10,
        3000,
        'Description'
      );
      const pricePerDay = validateNumberRange(
        body.pricePerDay,
        1,
        100000,
        'Daily price'
      );
      const location = validateRequiredString(body.location, 2, 120, 'Location');
      const availability =
        body.availability !== undefined
          ? validateAvailability(body.availability)
          : 'available';
      const year = validateIntegerRange(body.year, 1950, 2100, 'Year');
      const images = parseEquipmentImagesInput(body.images, authUser);

      const created = await Equipment.create({
        name,
        category,
        description,
        pricePerDay,
        location,
        availability,
        images,
        owner: authUser._id,
        rating: null,
        reviewCount: 0,
        year,
        postedDate: todayIstIso(),
        popular: false,
        bookingVersion: 0,
      });

      const populated = await Equipment.findById(created._id)
        .populate('owner', 'fullName location farmName phone rating reviewCount joinedYear')
        .lean();

      res.status(201).json({
        equipment: serializeEquipment(populated as never, {
          includeOwnerPhone: true,
          isBookedToday: false,
          bookedRanges: [],
        }),
      });
    } catch (err) {
      next(err);
    }
  }
);

equipmentRouter.patch(
  '/:id',
  requireAuth,
  requireRole('owner', 'admin'),
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const equipmentId = parseObjectId(req.params.id, 'equipment ID');
      const body = asBodyObject(req.body);

      const equipment = await Equipment.findById(equipmentId);
      if (!equipment) {
        throw new AppError('Equipment listing not found.', 404, 'NOT_FOUND');
      }

      const isAdmin = authUser.roles.includes('admin');
      if (!isAdmin && !equipment.owner.equals(authUser._id)) {
        throw new AppError(
          'Forbidden: you can only modify your own equipment listings.',
          403,
          'FORBIDDEN'
        );
      }

      for (const protectedField of [
        'owner',
        'rating',
        'reviewCount',
        'bookingVersion',
        'postedDate',
        'popular',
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

      if (body.name !== undefined) {
        equipment.name = validateRequiredString(body.name, 3, 140, 'Equipment name');
      }
      if (body.category !== undefined) {
        equipment.category = validateCategory(body.category);
      }
      if (body.description !== undefined) {
        equipment.description = validateRequiredString(
          body.description,
          10,
          3000,
          'Description'
        );
      }
      if (body.pricePerDay !== undefined) {
        equipment.pricePerDay = validateNumberRange(
          body.pricePerDay,
          1,
          100000,
          'Daily price'
        );
      }
      if (body.location !== undefined) {
        equipment.location = validateRequiredString(body.location, 2, 120, 'Location');
      }
      if (body.availability !== undefined) {
        equipment.availability = validateAvailability(body.availability);
      }
      if (body.year !== undefined) {
        equipment.year = validateIntegerRange(body.year, 1950, 2100, 'Year');
      }

      const removedPublicIds: string[] = [];
      if (body.images !== undefined) {
        const nextImages = parseEquipmentImagesInput(body.images, authUser);
        const nextPublicIds = new Set(
          nextImages
            .map((img) => img.publicId)
            .filter((pid): pid is string => Boolean(pid))
        );
        for (const existingImg of equipment.images) {
          if (existingImg.publicId && !nextPublicIds.has(existingImg.publicId)) {
            removedPublicIds.push(existingImg.publicId);
          }
        }
        equipment.images = nextImages;
      }

      await equipment.save();

      if (removedPublicIds.length > 0 && isCloudinaryConfigured()) {
        await Promise.allSettled(
          removedPublicIds.map((pid) =>
            cloudinary.uploader.destroy(pid, { resource_type: 'image' })
          )
        );
      }

      const populated = await Equipment.findById(equipment._id)
        .populate('owner', 'fullName location farmName phone rating reviewCount joinedYear')
        .lean();

      res.json({
        equipment: serializeEquipment(populated as never, {
          includeOwnerPhone: true,
        }),
      });
    } catch (err) {
      next(err);
    }
  }
);

equipmentRouter.delete(
  '/:id',
  requireAuth,
  requireRole('owner', 'admin'),
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const equipmentId = parseObjectId(req.params.id, 'equipment ID');

      const equipment = await Equipment.findById(equipmentId);
      if (!equipment) {
        throw new AppError('Equipment listing not found.', 404, 'NOT_FOUND');
      }

      const isAdmin = authUser.roles.includes('admin');
      if (!isAdmin && !equipment.owner.equals(authUser._id)) {
        throw new AppError(
          'Forbidden: you can only delete your own equipment listings.',
          403,
          'FORBIDDEN'
        );
      }

      const todayStartUtc = parseIsoDateUtcMidnight(todayIstIso());
      const activeApproved = await RentalRequest.exists({
        equipment: equipment._id,
        status: 'approved',
        endDateExclusiveUtc: { $gt: todayStartUtc },
      });

      if (activeApproved) {
        throw new AppError(
          'Cannot delete equipment with active or upcoming approved rentals.',
          409,
          'ACTIVE_RENTALS_EXIST'
        );
      }

      const pendingRequests = await RentalRequest.find({
        equipment: equipment._id,
        status: 'pending',
      })
        .select('_id renter')
        .lean();

      if (pendingRequests.length > 0) {
        await RentalRequest.updateMany(
          { equipment: equipment._id, status: 'pending' },
          { $set: { status: 'declined', declinedAt: new Date() } }
        );
        await Notification.insertMany(
          pendingRequests.map((reqItem) => ({
            user: reqItem.renter,
            title: 'Rental request declined',
            body: `The listing "${equipment.name}" was removed by its owner.`,
            type: 'rental',
            relatedModel: 'RentalRequest',
            relatedId: reqItem._id,
          }))
        );
      }

      const publicIds = equipment.images
        .map((img) => img.publicId)
        .filter((pid): pid is string => Boolean(pid));

      await Promise.all([
        SavedEquipment.deleteMany({ equipment: equipment._id }),
        Equipment.deleteOne({ _id: equipment._id }),
      ]);

      if (publicIds.length > 0 && isCloudinaryConfigured()) {
        await Promise.allSettled(
          publicIds.map((pid) =>
            cloudinary.uploader.destroy(pid, { resource_type: 'image' })
          )
        );
      }

      res.json({
        ok: true,
      });
    } catch (err) {
      next(err);
    }
  }
);
