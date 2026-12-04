import { v2 as cloudinary } from 'cloudinary';

function isPlaceholder(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  const normalized = trimmed.toLowerCase();
  return (
    trimmed.length === 0 ||
    normalized === 'leave empty' ||
    normalized === 'empty' ||
    normalized === 'none' ||
    normalized === 'n/a' ||
    normalized === 'null' ||
    normalized === 'undefined' ||
    normalized.startsWith('your_cloudinary_') ||
    normalized.startsWith('replace-with-') ||
    trimmed.includes('<')
  );
}

export function isCloudinaryConfigured(): boolean {
  return (
    !isPlaceholder(process.env.CLOUDINARY_CLOUD_NAME) &&
    !isPlaceholder(process.env.CLOUDINARY_API_KEY) &&
    !isPlaceholder(process.env.CLOUDINARY_API_SECRET)
  );
}

export function configureCloudinary(): boolean {
  if (!isCloudinaryConfigured()) {
    console.warn('[FarmEase] Cloudinary environment variables are not configured. Image uploads are disabled until configured.');
    return false;
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME!.trim(),
    api_key: process.env.CLOUDINARY_API_KEY!.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET!.trim(),
    secure: true,
  });

  return true;
}

export { cloudinary };
