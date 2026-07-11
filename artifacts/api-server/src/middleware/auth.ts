import type { NextFunction, Request, Response } from "express";
import { ACCESS_TOKEN_COOKIE, verifyAccessToken } from "../lib/auth";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: number;
    }
  }
}

/** Attaches req.userId if a valid access token cookie is present, but never rejects the request. */
export function attachUser(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[ACCESS_TOKEN_COOKIE];
  if (typeof token === "string") {
    const payload = verifyAccessToken(token);
    if (payload) {
      req.userId = payload.userId;
    }
  }
  next();
}

/** Rejects the request with 401 unless a valid access token cookie is present. Sets req.userId. */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = req.cookies?.[ACCESS_TOKEN_COOKIE];
  const payload = typeof token === "string" ? verifyAccessToken(token) : null;

  if (!payload) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  req.userId = payload.userId;
  next();
}
