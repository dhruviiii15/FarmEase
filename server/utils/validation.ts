import mongoose from 'mongoose';
import { AppError } from '../middleware/errorHandler.ts';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeAndValidateEmail(raw: unknown): string {
  if (typeof raw !== 'string') {
    throw new AppError('Email address is required.', 400, 'VALIDATION_ERROR');
  }
  const normalized = raw.trim().toLowerCase();
  if (!normalized || normalized.length > 254 || !EMAIL_RE.test(normalized)) {
    throw new AppError('Please provide a valid email address.', 400, 'VALIDATION_ERROR');
  }
  return normalized;
}

export function validatePasswordInput(
  raw: unknown,
  label = 'Password'
): string {
  if (typeof raw !== 'string') {
    throw new AppError(`${label} is required.`, 400, 'VALIDATION_ERROR');
  }
  if (raw.length < 8) {
    throw new AppError(
      `${label} must be at least 8 characters long.`,
      400,
      'VALIDATION_ERROR'
    );
  }
  if (raw.length > 128) {
    throw new AppError(
      `${label} cannot exceed 128 characters.`,
      400,
      'VALIDATION_ERROR'
    );
  }
  if (raw.trim().length === 0) {
    throw new AppError(
      `${label} cannot be only whitespace.`,
      400,
      'VALIDATION_ERROR'
    );
  }
  return raw;
}

export function validateRequiredString(
  raw: unknown,
  minLen: number,
  maxLen: number,
  label: string
): string {
  if (typeof raw !== 'string') {
    throw new AppError(`${label} is required.`, 400, 'VALIDATION_ERROR');
  }
  const trimmed = raw.trim();
  if (trimmed.length < minLen) {
    throw new AppError(
      `${label} must be at least ${minLen} characters.`,
      400,
      'VALIDATION_ERROR'
    );
  }
  if (trimmed.length > maxLen) {
    throw new AppError(
      `${label} cannot exceed ${maxLen} characters.`,
      400,
      'VALIDATION_ERROR'
    );
  }
  return trimmed;
}

export function validateOptionalString(
  raw: unknown,
  maxLen: number,
  label: string
): string | undefined {
  if (raw === undefined) {
    return undefined;
  }
  if (typeof raw !== 'string') {
    throw new AppError(`${label} must be a text value.`, 400, 'VALIDATION_ERROR');
  }
  const trimmed = raw.trim();
  if (trimmed.length > maxLen) {
    throw new AppError(
      `${label} cannot exceed ${maxLen} characters.`,
      400,
      'VALIDATION_ERROR'
    );
  }
  return trimmed;
}

export function parseObjectId(
  raw: unknown,
  label = 'resource ID'
): mongoose.Types.ObjectId {
  if (typeof raw !== 'string' || !mongoose.Types.ObjectId.isValid(raw)) {
    throw new AppError(`Invalid ${label}.`, 400, 'INVALID_ID');
  }
  return new mongoose.Types.ObjectId(raw);
}

export function validateNumberRange(
  raw: unknown,
  min: number,
  max: number,
  label: string
): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (typeof raw === 'boolean' || raw === '' || raw === null || raw === undefined || !Number.isFinite(num)) {
    throw new AppError(`${label} must be a valid number.`, 400, 'VALIDATION_ERROR');
  }
  if (num < min || num > max) {
    throw new AppError(
      `${label} must be between ${min} and ${max}.`,
      400,
      'VALIDATION_ERROR'
    );
  }
  return num;
}

export function validateIntegerRange(
  raw: unknown,
  min: number,
  max: number,
  label: string
): number {
  const num = validateNumberRange(raw, min, max, label);
  if (!Number.isInteger(num)) {
    throw new AppError(`${label} must be a whole number.`, 400, 'VALIDATION_ERROR');
  }
  return num;
}

export function parsePagination(
  query: Record<string, unknown>,
  defaultLimit = 20,
  maxLimit = 50
): { page: number; limit: number; skip: number } {
  const rawPage = Number(query.page);
  const rawLimit = Number(query.limit);
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit =
    Number.isInteger(rawLimit) && rawLimit >= 1
      ? Math.min(rawLimit, maxLimit)
      : defaultLimit;
  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

export function asBodyObject(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Request body must be a JSON object.', 400, 'INVALID_BODY');
  }
  return body as Record<string, unknown>;
}

