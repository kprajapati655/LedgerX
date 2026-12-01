import type { NextFunction, Request, Response } from 'express';

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = Number(process.env.RATE_LIMIT_MAX ?? 300);
const hits = new Map<string, { count: number; resetAt: number }>();

export function rateLimiterMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const entry = hits.get(key);

  if (!entry || now > entry.resetAt) {
    hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return next();
  }

  entry.count += 1;
  if (entry.count > MAX_REQUESTS_PER_WINDOW) {
    res.status(429).json({
      statusCode: 429,
      message: 'Rate limit exceeded. Please retry shortly.',
    });
    return;
  }

  next();
}
