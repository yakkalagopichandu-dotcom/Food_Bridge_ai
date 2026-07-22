import { Request, Response, NextFunction } from "express";
import { verifyToken } from "@clerk/backend";
import { prisma } from "../lib/prisma";

export interface AuthedRequest extends Request {
  clerkUserId?: string;
  dbUser?: Awaited<ReturnType<typeof prisma.user.findUnique>>;
}

/**
 * Verifies the Clerk session token sent as "Authorization: Bearer <token>".
 * On success, attaches `clerkUserId` (and `dbUser` if a matching row exists)
 * to the request. Does NOT reject requests without a token — use
 * `requireAuth` for routes that must be protected.
 */
export async function attachUser(req: AuthedRequest, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      console.debug("[auth] no Authorization header");
      return next();
    }

    const token = header.slice("Bearer ".length);
    const payload = await verifyToken(token, {
      secretKey: process.env.CLERK_SECRET_KEY,
    });

    console.debug(`[auth] verified token for clerkId=${payload.sub}`);

    req.clerkUserId = payload.sub;
    req.dbUser = await prisma.user.findUnique({ where: { clerkId: payload.sub } });
    console.debug(`[auth] dbUser=${req.dbUser ? `${req.dbUser.id} role=${req.dbUser.role}` : 'null'}`);
    next();
  } catch (err) {
    // Invalid/expired token — treat as unauthenticated rather than crashing
    console.debug("[auth] verifyToken failed", err);
    next();
  }
}

/** Rejects the request with 401 unless a valid Clerk session was attached. */
export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.clerkUserId) {
    const debug = process.env.NODE_ENV !== 'production' ? { clerkUserId: null } : undefined;
    return res.status(401).json(Object.assign({ error: "Authentication required." }, debug ? { debug } : {}));
  }
  next();
}

/** Rejects the request with 403 unless the authenticated user has one of `roles`. */
export function requireRole(...roles: string[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.dbUser) {
      const debug = process.env.NODE_ENV !== 'production' ? { clerkUserId: req.clerkUserId ?? null } : undefined;
      return res.status(401).json(Object.assign({ error: "Authentication required." }, debug ? { debug } : {}));
    }
    if (!roles.includes(req.dbUser.role)) {
      const debug = process.env.NODE_ENV !== 'production' ? { clerkUserId: req.clerkUserId ?? null, role: req.dbUser.role } : undefined;
      return res.status(403).json(Object.assign({ error: `Requires role: ${roles.join(" or ")}` }, debug ? { debug } : {}));
    }
    next();
  };
}
