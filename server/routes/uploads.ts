import { fileTypeFromBuffer } from 'file-type';
import { Router, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.ts';
import { getAuthUser, requireAuth, requireRole } from '../middleware/auth.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { requireDatabase } from '../middleware/requireDatabase.ts';
import { Equipment } from '../models/index.ts';
import { asBodyObject, parseObjectId, validateRequiredString } from '../utils/validation.ts';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_IMAGES_PER_LISTING = 3;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: MAX_IMAGES_PER_LISTING,
  },
});

function uploadBufferToCloudinary(
  buffer: Buffer,
  folder: string
): Promise<{ url: string; publicId: string }> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        use_filename: false,
        unique_filename: true,
      },
      (error, result) => {
        if (error || !result) {
          reject(
            new AppError(
              error?.message || 'Cloudinary image upload failed.',
              502,
              'UPLOAD_FAILED'
            )
          );
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
}

export const uploadsRouter = Router();

uploadsRouter.post(
  '/equipment-images',
  requireAuth,
  requireRole('owner', 'admin'),
  (req: Request, res: Response, next: NextFunction): void => {
    if (!isCloudinaryConfigured()) {
      next(
        new AppError(
          'Cloudinary image storage is not configured on the server.',
          503,
          'CLOUDINARY_UNCONFIGURED'
        )
      );
      return;
    }

    uploadMiddleware.array('images', MAX_IMAGES_PER_LISTING)(req, res, (err) => {
      if (err) {
        next(err);
        return;
      }
      next();
    });
  },
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = getAuthUser(req);
      const files = req.files as Express.Multer.File[] | undefined;

      if (!files || files.length === 0) {
        throw new AppError(
          'Please attach between 1 and 3 image files under the "images" field.',
          400,
          'NO_FILES'
        );
      }

      if (files.length > MAX_IMAGES_PER_LISTING) {
        throw new AppError(
          `Maximum ${MAX_IMAGES_PER_LISTING} images allowed per upload.`,
          400,
          'TOO_MANY_FILES'
        );
      }

      // Validate actual file signatures (magic bytes) rather than trusting filenames/headers
      for (const file of files) {
        if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
          throw new AppError(
            'Each image must be non-empty and no larger than 5 MB.',
            400,
            'INVALID_FILE_SIZE'
          );
        }
        const detected = await fileTypeFromBuffer(file.buffer);
        if (!detected || !ALLOWED_MIME_TYPES.has(detected.mime)) {
          throw new AppError(
            'Unsupported image format. Only JPEG, PNG, and WebP images are allowed.',
            400,
            'INVALID_FILE_TYPE'
          );
        }
      }

      const ownerFolder = `farmease/equipment/${user._id.toString()}`;
      const uploaded = await Promise.all(
        files.map((file) => uploadBufferToCloudinary(file.buffer, ownerFolder))
      );

      res.status(201).json({
        images: uploaded,
      });
    } catch (err) {
      next(err);
    }
  }
);

uploadsRouter.delete(
  '/equipment-images',
  requireAuth,
  requireRole('owner', 'admin'),
  requireDatabase,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!isCloudinaryConfigured()) {
        throw new AppError(
          'Cloudinary image storage is not configured on the server.',
          503,
          'CLOUDINARY_UNCONFIGURED'
        );
      }

      const user = getAuthUser(req);
      const isAdmin = user.roles.includes('admin');
      const body =
        req.body && typeof req.body === 'object' ? asBodyObject(req.body) : {};
      const rawPublicId = body.publicId ?? req.query.publicId;
      const publicId = validateRequiredString(rawPublicId, 3, 300, 'Image publicId');

      if (publicId.includes('..')) {
        throw new AppError('Invalid image publicId.', 400, 'INVALID_PUBLIC_ID');
      }

      const rawEquipmentId = body.equipmentId ?? req.query.equipmentId;
      let targetEquipment = null;

      if (rawEquipmentId !== undefined) {
        const equipmentObjectId = parseObjectId(rawEquipmentId, 'equipment ID');
        targetEquipment = await Equipment.findById(equipmentObjectId);
        if (!targetEquipment) {
          throw new AppError('Equipment listing not found.', 404, 'NOT_FOUND');
        }
        if (!isAdmin && !targetEquipment.owner.equals(user._id)) {
          throw new AppError(
            'Forbidden: you can only delete images for your own equipment.',
            403,
            'FORBIDDEN'
          );
        }
        const hasImage = targetEquipment.images.some(
          (img) => img.publicId === publicId
        );
        if (!hasImage) {
          throw new AppError(
            'Image does not belong to the specified equipment listing.',
            404,
            'NOT_FOUND'
          );
        }
      } else {
        targetEquipment = await Equipment.findOne({ 'images.publicId': publicId });
        if (targetEquipment) {
          if (!isAdmin && !targetEquipment.owner.equals(user._id)) {
            throw new AppError(
              'Forbidden: you can only delete images for your own equipment.',
              403,
              'FORBIDDEN'
            );
          }
        } else if (
          !isAdmin &&
          !publicId.startsWith(`farmease/equipment/${user._id.toString()}/`)
        ) {
          throw new AppError(
            'Forbidden: you do not own this uploaded image.',
            403,
            'FORBIDDEN'
          );
        }
      }

      if (targetEquipment && targetEquipment.images.length <= 1) {
        throw new AppError(
          'An active equipment listing must retain at least 1 image.',
          400,
          'MIN_IMAGES_REQUIRED'
        );
      }

      await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });

      if (targetEquipment) {
        targetEquipment.images = targetEquipment.images.filter(
          (img) => img.publicId !== publicId
        );
        await targetEquipment.save();
      }

      res.json({
        ok: true,
        publicId,
      });
    } catch (err) {
      next(err);
    }
  }
);
