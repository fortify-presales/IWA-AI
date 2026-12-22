import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger.js';

export function requestLogger(req: Request, res: Response, next: NextFunction) {
  // INSECURE: logs the full URL, including verification and reset tokens in query strings, at the default debug level (CWE-532)
  // Purpose: demonstrates sensitive data in logs for Fortify FAA
  // Fix: Log only req.path (or redact sensitive query parameters) and default to info level in production
  logger.debug(`${req.method} ${req.originalUrl}`);
  next();
}
