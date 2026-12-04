import { Router, type NextFunction, type Request, type Response } from 'express';
import { type Types } from 'mongoose';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { requireDatabase } from '../middleware/requireDatabase.ts';
import { Equipment, RentalRequest, SavedEquipment } from '../models/index.ts';
import {
  addDaysIso,
  parseIsoDateUtcMidnight,
  todayIstIso,
} from '../utils/dates.ts';
import {
  asBodyObject,
  parseObjectId,
  parsePagination,
} from '../utils/validation.ts';

interface PopulatedSavedEquipmentDoc {
  _id: Types.ObjectId;
  createdAt: Date;
  equipment: {
    _id: Types.ObjectId;
    name: string;
    category: string;
    description: string;
    pricePerDay: number;
    location: string;
    availability: string;
    images: Array<{ url: string; publicId?: string | null }>;
    rating: number | null;
    reviewCount: number;
    year: number;
    postedDate: string;
    popular?: boolean;
    owner?: {
      _id: Types.ObjectId;
      fullName: string;
      location: string;
      farmName: string;
      rating: number | null;
      reviewCount: number;
      joinedYear: number;
    };
  } | null;
}

export const savedEquipmentRouter = Router();

savedEquipmentRouter.get(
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
      const [total, docs] = await Promise.all([
        SavedEquipment.countDocuments(filter),
        SavedEquipment.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate({
            path: 'equipment',
            populate: {
              path: 'owner',
              select: 'fullName location farmName rating reviewCount joinedYear',
            },
          })
          .lean(),
      ]);

      const typedDocs = docs as unknown as PopulatedSavedEquipmentDoc[];
      const validDocs = typedDocs.filter((entry) => Boolean(entry.equipment));
      const eqIds = validDocs.map((entry) => entry.equipment!._id);

      const bookedTodayIds = new Set<string>();
      if (eqIds.length > 0) {
        const todayIso = todayIstIso();
        const todayStartUtc = parseIsoDateUtcMidnight(todayIso);
        const todayEndUtc = parseIsoDateUtcMidnight(addDaysIso(todayIso, 1));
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

      const items = validDocs.map((entry) => {
        const eq = entry.equipment!;
        return {
          savedId: entry._id.toString(),
          savedAt: entry.createdAt,
          equipment: {
            id: eq._id.toString(),
            name: eq.name,
            category: eq.category,
            description: eq.description,
            pricePerDay: eq.pricePerDay,
            location: eq.location,
            availability: eq.availability,
            images: eq.images.map((img) => ({
              url: img.url,
              publicId: img.publicId ?? null,
            })),
            rating: eq.rating ?? null,
            reviews: eq.reviewCount ?? 0,
            year: eq.year,
            postedDate: eq.postedDate,
            popular: Boolean(eq.popular),
            isBookedToday: bookedTodayIds.has(eq._id.toString()),
            owner: eq.owner
              ? {
                  id: eq.owner._id.toString(),
                  name: eq.owner.fullName,
                  location: eq.owner.location,
                  farmName: eq.owner.farmName,
                  rating: eq.owner.rating ?? null,
                  reviews: eq.owner.reviewCount ?? 0,
                  joinedYear: eq.owner.joinedYear,
                }
              : null,
          },
        };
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

savedEquipmentRouter.post(
  '/',
  requireAuth,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const body = asBodyObject(req.body);
      const equipmentId = parseObjectId(body.equipmentId, 'equipment ID');

      const exists = await Equipment.exists({ _id: equipmentId });
      if (!exists) {
        throw new AppError('Equipment listing not found.', 404, 'NOT_FOUND');
      }

      try {
        const created = await SavedEquipment.create({
          user: authUser._id,
          equipment: equipmentId,
        });

        res.status(201).json({
          saved: {
            id: created._id.toString(),
            equipmentId: equipmentId.toString(),
            createdAt: created.createdAt,
          },
        });
      } catch (err) {
        const dup = err as { code?: number };
        if (dup?.code === 11000) {
          throw new AppError(
            'This equipment is already saved.',
            409,
            'ALREADY_SAVED'
          );
        }
        throw err;
      }
    } catch (err) {
      next(err);
    }
  }
);

savedEquipmentRouter.delete(
  '/:equipmentId',
  requireAuth,
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authUser = (req as AuthenticatedRequest).authUser!;
      const equipmentId = parseObjectId(req.params.equipmentId, 'equipment ID');

      const result = await SavedEquipment.deleteOne({
        user: authUser._id,
        equipment: equipmentId,
      });

      if (result.deletedCount === 0) {
        throw new AppError(
          'Saved equipment entry not found.',
          404,
          'NOT_FOUND'
        );
      }

      res.json({
        ok: true,
        equipmentId: equipmentId.toString(),
      });
    } catch (err) {
      next(err);
    }
  }
);
