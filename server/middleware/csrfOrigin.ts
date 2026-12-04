import type { NextFunction, Request, Response } from 'express';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function parseOrigin(value: string | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function getAllowedOrigins(req: Request): Set<string> {
  const allowed = new Set<string>();

  const configuredAppUrl = parseOrigin(process.env.APP_URL?.trim());
  if (configuredAppUrl) {
    allowed.add(configuredAppUrl);
  }

  const forwardedHost = req.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwardedHost || req.get('host')?.trim();
  const forwardedProto = req.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const protocol = forwardedProto || req.protocol || 'http';

  if (host) {
    const requestOrigin = parseOrigin(`${protocol}://${host}`);
    if (requestOrigin) {
      allowed.add(requestOrigin);
    }
  }

  if (process.env.NODE_ENV !== 'production') {
    const port = Number(process.env.PORT) || 3000;
    allowed.add(`http://localhost:${port}`);
    allowed.add(`http://127.0.0.1:${port}`);
  }

  return allowed;
}

export function csrfOriginProtection(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const originHeader = req.get('origin');
  const refererHeader = req.get('referer');
  const allowedOrigins = getAllowedOrigins(req);

  if (originHeader) {
    const parsedOrigin = parseOrigin(originHeader);
    if (!parsedOrigin || !allowedOrigins.has(parsedOrigin)) {
      res.status(403).json({
        error: 'Forbidden: cross-origin state-changing request rejected.',
      });
      return;
    }
    next();
    return;
  }

  if (refererHeader) {
    const parsedReferer = parseOrigin(refererHeader);
    if (!parsedReferer || !allowedOrigins.has(parsedReferer)) {
      res.status(403).json({
        error: 'Forbidden: untrusted referer on state-changing request.',
      });
      return;
    }
    next();
    return;
  }

  // If browser cookies are attached without Origin/Referer, require an explicit custom header
  // so legacy cross-site form submissions cannot bypass CSRF protection.
  if (req.headers.cookie && !req.get('x-requested-with')) {
    res.status(403).json({
      error: 'Forbidden: missing origin verification header.',
    });
    return;
  }

  next();
}
