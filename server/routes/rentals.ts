import { Router, type NextFunction, type Request, type Response } from 'express';
import mongoose, { type Types } from 'mongoose';
import {
  requireAuth,
  requireRole,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { requireDatabase } from '../middleware/requireDatabase.ts';
import {
  Equipment,
  Notification,
  RENTAL_STATUSES,
  RentalRequest,
  type RentalStatus,
} from '../models/index.ts';
import {
  calculateHalfOpenRentalSpan,
  parseIsoDateUtcMidnight,
  todayIstIso,
} from '../utils/dates.ts';
import {
  asBodyObject,
  parseObjectId,
  parsePagination,
  validateOptionalString,
} from '../utils/validation.ts';

interface PopulatedUserSummary {
  _id: Types.ObjectId;
  fullName: string;
  phone?: string;
  location?: string;
  farmName?: string;
}

interface PopulatedEquipmentSummary {
  _id: Types.ObjectId;
  name: string;
  category: string;
  location: string;
  pricePerDay: number;
  availability: string;
  images: Array<{ url: string; publicId?: string | null }>;
}

function serializeRental(doc: {
  _id: Types.ObjectId;
  equipment: PopulatedEquipmentSummary | Types.ObjectId;
  renter: PopulatedUserSummary | Types.ObjectId;
  owner: PopulatedUserSummary | Types.ObjectId;
  startDate: string;
  endDate: string;
  days: number;
  dailyRateSnapshot: number;
  totalPrice: number;
  status: RentalStatus;
  message: string;
  bookingVersion: number;
  approvedAt: Date | null;
  declinedAt: Date | null;
  cancelledAt: Date | null;
  cancelledBy: Types.ObjectId | null;
  returnRequestedByRenterAt: Date | null;
  completedAt: Date | null;
  completedByAdminOverride: boolean;
  createdAt: Date;
  updatedAt: Date;
}) {
  const eqObj =
    doc.equipment && typeof doc.equipment === 'object' && 'name' in doc.equipment
      ? (doc.equipment as PopulatedEquipmentSummary)
      : null;
  const renterObj =
    doc.renter && typeof doc.renter === 'object' && 'fullName' in doc.renter
      ? (doc.renter as PopulatedUserSummary)
      : null;
  const ownerObj =
    doc.owner && typeof doc.owner === 'object' && 'fullName' in doc.owner
      ? (doc.owner as PopulatedUserSummary)
      : null;

  return {
    id: doc._id.toString(),
    equipmentId: eqObj ? eqObj._id.toString() : String(doc.equipment),
    equipmentName: eqObj?.name ?? null,
    equipmentCategory: eqObj?.category ?? null,
    equipmentLocation: eqObj?.location ?? null,
    equipmentImage: eqObj?.images?.[0]?.url ?? null,
    equipmentAvailability: eqObj?.availability ?? null,
    renterId: renterObj ? renterObj._id.toString() : String(doc.renter),
    renterName: renterObj?.fullName ?? null,
    renterPhone: renterObj?.phone ?? null,
    ownerId: ownerObj ? ownerObj._id.toString() : String(doc.owner),
    ownerName: ownerObj?.fullName ?? null,
    ownerPhone: ownerObj?.phone ?? null,
    startDate: doc.startDate,
    endDate: doc.endDate,
    days: doc.days,
    dailyRateSnapshot: doc.dailyRateSnapshot,
    totalPrice: doc.totalPrice,
    status: doc.status,
    message: doc.message,
    bookingVersion: doc.bookingVersion,
    approvedAt: doc.approvedAt,
    declinedAt: doc.declinedAt,
    cancelledAt: doc.cancelledAt,
    cancelledBy: doc.cancelledBy ? doc.cancelledBy.toString() : null,
    returnRequestedByRenterAt: doc.returnRequestedByRenterAt,
    completedAt: doc.completedAt,
    completedByAdminOverride: doc.completedByAdminOverride,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function fetchPopulatedRental(rentalId: Types.ObjectId) {
  return RentalRequest.findById(rentalId)
    .populate('equipment', 'name category location pricePerDay availability images')
    .populate('renter', 'fullName phone location farmName')
    .populate('owner', 'fullName phone location farmName')
    .lean();
}

export const rentalsRouter = Router();

// Public booked-ranges endpoint without any personal renter/owner details
rentalsRouter.get(
  '/booked-ranges/:equipmentId',
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const equipmentId = parseObjectId(req.params.equipmentId, 'equipment ID');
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

rentalsRouter.get(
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

      const roleFilter =
        typeof req.query.role === 'string' ? req.query.role.trim() : 'all';

      const filter: Record<string, unknown> = {};
      if (roleFilter === 'renter') {
        filter.renter = authUser._id;
      } else if (roleFilter === 'owner') {
        filter.owner = authUser._id;
      } else if (roleFilter === 'all') {
        filter.$or = [{ renter: authUser._id }, { owner: authUser._id }];
      } else {
        throw new AppError(
          'Role filter must be "renter", "owner", or "all".',
          400,
          'VALIDATION_ERROR'
        );
      }

      if (
        typeof req.query.status === 'string' &&
        req.query.status.trim() !== '' &&
        req.query.status.trim() !== 'all'
      ) {
        const status = req.query.status.trim();
        if (!(RENTAL_STATUSES as readonly string[]).includes(status)) {
          throw new AppError(
            `Status must be one of: ${RENTAL_STATUSES.join(', ')}.`,
            400,
            'VALIDATION_ERROR'
          );
        }
        filter.status = status;
      }

      const [total, docs] = await Promise.all([
        RentalRequest.countDocuments(filter),
        RentalRequest.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate('equipment', 'name category location pricePerDay availability images')
          .populate('renter', 'fullName phone location farmName')
          .populate('owner', 'fullName phone location farmName')
          .lean(),
      ]);

      res.json({
        items: docs.map((doc) => serializeRental(doc as never)),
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

rentalsRouter.post(
  '/',
  requireAuth,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const body = asBodyObject(req.body);

      const equipmentId = parseObjectId(body.equipmentId, 'equipment ID');
      if (typeof body.startDate !== 'string' || typeof body.endDate !== 'string') {
        throw new AppError(
          'Both startDate and endDate (YYYY-MM-DD) are required.',
          400,
          'VALIDATION_ERROR'
        );
      }

      let span: { startDateUtc: Date; endDateExclusiveUtc: Date; days: number };
      try {
        span = calculateHalfOpenRentalSpan(
          body.startDate.trim(),
          body.endDate.trim(),
          { rejectPastStart: true, maxDays: 365 }
        );
      } catch (err) {
        throw new AppError(
          err instanceof Error ? err.message : 'Invalid rental dates.',
          400,
          'VALIDATION_ERROR'
        );
      }

      const message =
        validateOptionalString(body.message, 1000, 'Rental message') ?? '';

      const equipment = await Equipment.findById(equipmentId);
      if (!equipment) {
        throw new AppError('Equipment listing not found.', 404, 'NOT_FOUND');
      }

      if (equipment.owner.equals(authUser._id)) {
        throw new AppError(
          'Owners cannot rent their own equipment.',
          400,
          'SELF_RENTAL'
        );
      }

      if (equipment.availability !== 'available') {
        throw new AppError(
          'This equipment is currently under maintenance and unavailable for booking.',
          409,
          'EQUIPMENT_UNAVAILABLE'
        );
      }

      const [overlappingApproved, overlappingOwnPending] = await Promise.all([
        RentalRequest.exists({
          equipment: equipment._id,
          status: 'approved',
          startDateUtc: { $lt: span.endDateExclusiveUtc },
          endDateExclusiveUtc: { $gt: span.startDateUtc },
        }),
        RentalRequest.exists({
          equipment: equipment._id,
          renter: authUser._id,
          status: 'pending',
          startDateUtc: { $lt: span.endDateExclusiveUtc },
          endDateExclusiveUtc: { $gt: span.startDateUtc },
        }),
      ]);

      if (overlappingApproved) {
        throw new AppError(
          'Selected dates overlap with an existing approved rental.',
          409,
          'DATE_CONFLICT'
        );
      }

      if (overlappingOwnPending) {
        throw new AppError(
          'You already have a pending rental request overlapping these dates.',
          409,
          'DUPLICATE_PENDING_REQUEST'
        );
      }

      // Server-calculated price snapshot (never trust client-sent totals)
      const dailyRateSnapshot = equipment.pricePerDay;
      const totalPrice = span.days * dailyRateSnapshot;

      const created = await RentalRequest.create({
        equipment: equipment._id,
        renter: authUser._id,
        owner: equipment.owner,
        startDate: body.startDate.trim(),
        endDate: body.endDate.trim(),
        startDateUtc: span.startDateUtc,
        endDateExclusiveUtc: span.endDateExclusiveUtc,
        days: span.days,
        dailyRateSnapshot,
        totalPrice,
        status: 'pending',
        message,
        bookingVersion: equipment.bookingVersion,
      });

      await Notification.create({
        user: equipment.owner,
        title: 'New rental request',
        body: `${authUser.fullName} requested ${equipment.name} (${body.startDate.trim()} to ${body.endDate.trim()}, ${span.days} days).`,
        type: 'rental',
        relatedModel: 'RentalRequest',
        relatedId: created._id,
      });

      const populated = await fetchPopulatedRental(created._id);
      res.status(201).json({
        rental: serializeRental((populated ?? created.toObject()) as never),
      });
    } catch (err) {
      next(err);
    }
  }
);

rentalsRouter.patch(
  '/:id/approve',
  requireAuth,
  requireRole('owner', 'admin'),
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const session = await mongoose.startSession();
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const rentalId = parseObjectId(req.params.id, 'rental request ID');
      const isAdmin = authUser.roles.includes('admin');

      await session.withTransaction(async () => {
        const rental = await RentalRequest.findById(rentalId).session(session);
        if (!rental) {
          throw new AppError('Rental request not found.', 404, 'NOT_FOUND');
        }

        if (!isAdmin && !rental.owner.equals(authUser._id)) {
          throw new AppError(
            'Forbidden: only the equipment owner can approve this request.',
            403,
            'FORBIDDEN'
          );
        }

        if (rental.status !== 'pending') {
          throw new AppError(
            'Only pending rental requests can be approved.',
            409,
            'INVALID_TRANSITION'
          );
        }

        if (rental.startDate < todayIstIso()) {
          throw new AppError(
            'Cannot approve a rental request whose start date has already passed.',
            409,
            'PAST_START_DATE'
          );
        }

        const equipment = await Equipment.findById(rental.equipment).session(session);
        if (!equipment) {
          throw new AppError('Equipment listing not found.', 404, 'NOT_FOUND');
        }

        if (equipment.availability !== 'available') {
          throw new AppError(
            'Cannot approve while equipment is under maintenance.',
            409,
            'EQUIPMENT_UNAVAILABLE'
          );
        }

        // Optimistic lock bump on Equipment.bookingVersion inside transaction
        const lockedEquipment = await Equipment.findOneAndUpdate(
          {
            _id: equipment._id,
            bookingVersion: equipment.bookingVersion,
            availability: 'available',
          },
          { $inc: { bookingVersion: 1 } },
          { new: true, session }
        );

        if (!lockedEquipment) {
          throw new AppError(
            'Concurrent booking modification detected. Please retry approval.',
            409,
            'BOOKING_VERSION_CONFLICT'
          );
        }

        // Overlap guard inside the same transaction
        const overlapping = await RentalRequest.findOne({
          _id: { $ne: rental._id },
          equipment: equipment._id,
          status: 'approved',
          startDateUtc: { $lt: rental.endDateExclusiveUtc },
          endDateExclusiveUtc: { $gt: rental.startDateUtc },
        }).session(session);

        if (overlapping) {
          throw new AppError(
            'Cannot approve: selected dates overlap with an already approved rental.',
            409,
            'DATE_CONFLICT'
          );
        }

        const updatedRental = await RentalRequest.findOneAndUpdate(
          { _id: rental._id, status: 'pending' },
          {
            $set: {
              status: 'approved',
              approvedAt: new Date(),
              bookingVersion: lockedEquipment.bookingVersion,
            },
          },
          { new: true, session }
        );

        if (!updatedRental) {
          throw new AppError(
            'Rental request status changed concurrently.',
            409,
            'CONCURRENT_MODIFICATION'
          );
        }

        await Notification.create(
          [
            {
              user: rental.renter,
              title: 'Rental approved',
              body: `Your booking for ${equipment.name} (${rental.startDate} to ${rental.endDate}) has been approved.`,
              type: 'rental',
              relatedModel: 'RentalRequest',
              relatedId: rental._id,
            },
          ],
          { session }
        );
      });

      const populated = await fetchPopulatedRental(rentalId);
      res.json({
        rental: serializeRental(populated as never),
      });
    } catch (err) {
      next(err);
    } finally {
      await session.endSession();
    }
  }
);

rentalsRouter.patch(
  '/:id/decline',
  requireAuth,
  requireRole('owner', 'admin'),
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const rentalId = parseObjectId(req.params.id, 'rental request ID');
      const isAdmin = authUser.roles.includes('admin');

      const rental = await RentalRequest.findById(rentalId);
      if (!rental) {
        throw new AppError('Rental request not found.', 404, 'NOT_FOUND');
      }

      if (!isAdmin && !rental.owner.equals(authUser._id)) {
        throw new AppError(
          'Forbidden: only the equipment owner can decline this request.',
          403,
          'FORBIDDEN'
        );
      }

      const updated = await RentalRequest.findOneAndUpdate(
        { _id: rentalId, status: 'pending' },
        { $set: { status: 'declined', declinedAt: new Date() } },
        { new: true }
      );

      if (!updated) {
        throw new AppError(
          'Only pending rental requests can be declined.',
          409,
          'INVALID_TRANSITION'
        );
      }

      await Notification.create({
        user: updated.renter,
        title: 'Rental request declined',
        body: `Your rental request (${updated.startDate} to ${updated.endDate}) was declined by the owner.`,
        type: 'rental',
        relatedModel: 'RentalRequest',
        relatedId: updated._id,
      });

      const populated = await fetchPopulatedRental(rentalId);
      res.json({
        rental: serializeRental(populated as never),
      });
    } catch (err) {
      next(err);
    }
  }
);

rentalsRouter.patch(
  '/:id/cancel',
  requireAuth,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const session = await mongoose.startSession();
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const rentalId = parseObjectId(req.params.id, 'rental request ID');
      const isAdmin = authUser.roles.includes('admin');

      await session.withTransaction(async () => {
        const rental = await RentalRequest.findById(rentalId).session(session);
        if (!rental) {
          throw new AppError('Rental request not found.', 404, 'NOT_FOUND');
        }

        const isRenter = rental.renter.equals(authUser._id);
        const isOwner = rental.owner.equals(authUser._id);

        if (!isRenter && !isOwner && !isAdmin) {
          throw new AppError(
            'Forbidden: you are not a party to this rental request.',
            403,
            'FORBIDDEN'
          );
        }

        if (rental.status !== 'pending' && rental.status !== 'approved') {
          throw new AppError(
            `Cannot cancel a rental with status "${rental.status}".`,
            409,
            'INVALID_TRANSITION'
          );
        }

        if (rental.status === 'pending' && isOwner && !isRenter && !isAdmin) {
          throw new AppError(
            'Owners should decline pending requests instead of cancelling them.',
            409,
            'INVALID_TRANSITION'
          );
        }

        if (
          rental.status === 'approved' &&
          isRenter &&
          !isAdmin &&
          todayIstIso() >= rental.startDate
        ) {
          throw new AppError(
            'Approved rentals that have already started cannot be cancelled; please submit a return request instead.',
            409,
            'CANNOT_CANCEL_STARTED_RENTAL'
          );
        }

        const wasApproved = rental.status === 'approved';
        let nextVersion = rental.bookingVersion;

        if (wasApproved) {
          const bumpedEq = await Equipment.findByIdAndUpdate(
            rental.equipment,
            { $inc: { bookingVersion: 1 } },
            { new: true, session }
          );
          if (bumpedEq) {
            nextVersion = bumpedEq.bookingVersion;
          }
        }

        const updated = await RentalRequest.findOneAndUpdate(
          { _id: rental._id, status: rental.status },
          {
            $set: {
              status: 'cancelled',
              cancelledAt: new Date(),
              cancelledBy: authUser._id,
              bookingVersion: nextVersion,
            },
          },
          { new: true, session }
        );

        if (!updated) {
          throw new AppError(
            'Rental status changed concurrently.',
            409,
            'CONCURRENT_MODIFICATION'
          );
        }

        const recipientId = isRenter ? rental.owner : rental.renter;
        await Notification.create(
          [
            {
              user: recipientId,
              title: 'Rental cancelled',
              body: `The rental (${rental.startDate} to ${rental.endDate}) was cancelled.`,
              type: 'rental',
              relatedModel: 'RentalRequest',
              relatedId: rental._id,
            },
          ],
          { session }
        );
      });

      const populated = await fetchPopulatedRental(rentalId);
      res.json({
        rental: serializeRental(populated as never),
      });
    } catch (err) {
      next(err);
    } finally {
      await session.endSession();
    }
  }
);

rentalsRouter.patch(
  '/:id/request-return',
  requireAuth,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const rentalId = parseObjectId(req.params.id, 'rental request ID');

      const rental = await RentalRequest.findById(rentalId);
      if (!rental) {
        throw new AppError('Rental request not found.', 404, 'NOT_FOUND');
      }

      if (!rental.renter.equals(authUser._id)) {
        throw new AppError(
          'Forbidden: only the renter can submit a return request.',
          403,
          'FORBIDDEN'
        );
      }

      if (rental.status !== 'approved') {
        throw new AppError(
          'Only approved rentals can be marked for return.',
          409,
          'INVALID_TRANSITION'
        );
      }

      if (rental.returnRequestedByRenterAt) {
        throw new AppError(
          'A return request has already been submitted for this rental.',
          409,
          'RETURN_ALREADY_REQUESTED'
        );
      }

      const updated = await RentalRequest.findOneAndUpdate(
        {
          _id: rentalId,
          renter: authUser._id,
          status: 'approved',
          returnRequestedByRenterAt: null,
        },
        { $set: { returnRequestedByRenterAt: new Date() } },
        { new: true }
      );

      if (!updated) {
        throw new AppError(
          'Unable to submit return request due to concurrent state change.',
          409,
          'CONCURRENT_MODIFICATION'
        );
      }

      await Notification.create({
        user: updated.owner,
        title: 'Equipment return requested',
        body: `${authUser.fullName} requested return confirmation for rental (${updated.startDate} to ${updated.endDate}).`,
        type: 'rental',
        relatedModel: 'RentalRequest',
        relatedId: updated._id,
      });

      const populated = await fetchPopulatedRental(rentalId);
      res.json({
        rental: serializeRental(populated as never),
      });
    } catch (err) {
      next(err);
    }
  }
);

rentalsRouter.patch(
  '/:id/complete',
  requireAuth,
  requireRole('owner', 'admin'),
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const rentalId = parseObjectId(req.params.id, 'rental request ID');
      const isAdmin = authUser.roles.includes('admin');

      const rental = await RentalRequest.findById(rentalId);
      if (!rental) {
        throw new AppError('Rental request not found.', 404, 'NOT_FOUND');
      }

      if (!isAdmin && !rental.owner.equals(authUser._id)) {
        throw new AppError(
          'Forbidden: only the equipment owner can complete this rental.',
          403,
          'FORBIDDEN'
        );
      }

      if (rental.status !== 'approved') {
        throw new AppError(
          'Only approved rentals can be marked as completed.',
          409,
          'INVALID_TRANSITION'
        );
      }

      if (!rental.returnRequestedByRenterAt) {
        throw new AppError(
          'Renter must submit a return request before the owner can complete this rental.',
          409,
          'RETURN_NOT_REQUESTED'
        );
      }

      const updated = await RentalRequest.findOneAndUpdate(
        {
          _id: rentalId,
          status: 'approved',
          returnRequestedByRenterAt: { $ne: null },
        },
        {
          $set: {
            status: 'completed',
            completedAt: new Date(),
            completedByAdminOverride: false,
          },
        },
        { new: true }
      );

      if (!updated) {
        throw new AppError(
          'Rental status changed concurrently.',
          409,
          'CONCURRENT_MODIFICATION'
        );
      }

      await Notification.create({
        user: updated.renter,
        title: 'Rental completed',
        body: `Your rental (${updated.startDate} to ${updated.endDate}) has been marked as completed.`,
        type: 'rental',
        relatedModel: 'RentalRequest',
        relatedId: updated._id,
      });

      const populated = await fetchPopulatedRental(rentalId);
      res.json({
        rental: serializeRental(populated as never),
      });
    } catch (err) {
      next(err);
    }
  }
);

// Separate protected admin-only override for disputes/abandoned returns
rentalsRouter.patch(
  '/:id/admin-complete',
  requireAuth,
  requireRole('admin'),
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const rentalId = parseObjectId(req.params.id, 'rental request ID');

      const rental = await RentalRequest.findById(rentalId);
      if (!rental) {
        throw new AppError('Rental request not found.', 404, 'NOT_FOUND');
      }

      if (rental.status !== 'approved') {
        throw new AppError(
          'Only approved rentals can be completed via admin override.',
          409,
          'INVALID_TRANSITION'
        );
      }

      const updated = await RentalRequest.findOneAndUpdate(
        { _id: rentalId, status: 'approved' },
        {
          $set: {
            status: 'completed',
            completedAt: new Date(),
            completedByAdminOverride: true,
          },
        },
        { new: true }
      );

      if (!updated) {
        throw new AppError(
          'Rental status changed concurrently.',
          409,
          'CONCURRENT_MODIFICATION'
        );
      }

      const populated = await fetchPopulatedRental(rentalId);
      res.json({
        rental: serializeRental(populated as never),
      });
    } catch (err) {
      next(err);
    }
  }
);
