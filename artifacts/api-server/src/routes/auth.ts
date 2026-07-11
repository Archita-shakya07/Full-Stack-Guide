import { Router, type IRouter, type Request, type Response } from "express";
import { eq, or } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { SignupBody, LoginBody } from "@workspace/api-zod";
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
  authCookieOptions,
  comparePassword,
  hashPassword,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../lib/auth";
import { storeRefreshToken, isRefreshTokenValid, revokeRefreshToken, revokeAllRefreshTokensForUser } from "../lib/refreshTokens";
import { requireAuth } from "../middleware/auth";

const router: IRouter = Router();

function toAuthUser(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    name: user.name,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    location: user.location,
    createdAt: user.createdAt,
  };
}

async function issueSession(res: Response, userId: number): Promise<void> {
  const accessToken = signAccessToken({ userId });
  const refreshToken = signRefreshToken({ userId });
  await storeRefreshToken(userId, refreshToken);

  res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
    ...authCookieOptions,
    maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000,
  });
  res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
    ...authCookieOptions,
    maxAge: REFRESH_TOKEN_TTL_SECONDS * 1000,
  });
}

function clearSessionCookies(res: Response): void {
  res.clearCookie(ACCESS_TOKEN_COOKIE, authCookieOptions);
  res.clearCookie(REFRESH_TOKEN_COOKIE, authCookieOptions);
}

router.post("/auth/signup", async (req: Request, res: Response): Promise<void> => {
  const parsed = SignupBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { username, email, password, name } = parsed.data;

  const [existing] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(or(eq(usersTable.username, username), eq(usersTable.email, email)));

  if (existing) {
    res.status(409).json({ error: "Username or email already in use" });
    return;
  }

  const passwordHash = await hashPassword(password);

  const [user] = await db
    .insert(usersTable)
    .values({
      username,
      email,
      passwordHash,
      name: name && name.length > 0 ? name : username,
    })
    .returning();

  if (!user) {
    res.status(500).json({ error: "Failed to create account" });
    return;
  }

  await issueSession(res, user.id);
  res.status(201).json(toAuthUser(user));
});

router.post("/auth/login", async (req: Request, res: Response): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { email, password } = parsed.data;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));

  if (!user || !(await comparePassword(password, user.passwordHash))) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  await issueSession(res, user.id);
  res.json(toAuthUser(user));
});

router.post("/auth/logout", async (req: Request, res: Response): Promise<void> => {
  const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];
  if (typeof refreshToken === "string") {
    await revokeRefreshToken(refreshToken);
  }
  clearSessionCookies(res);
  res.sendStatus(204);
});

router.post("/auth/refresh", async (req: Request, res: Response): Promise<void> => {
  const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];
  if (typeof refreshToken !== "string") {
    res.status(401).json({ error: "Refresh token missing" });
    return;
  }

  const payload = verifyRefreshToken(refreshToken);
  if (!payload || !(await isRefreshTokenValid(refreshToken))) {
    res.status(401).json({ error: "Refresh token invalid or expired" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, payload.userId));
  if (!user) {
    res.status(401).json({ error: "Refresh token invalid or expired" });
    return;
  }

  await revokeRefreshToken(refreshToken);
  await issueSession(res, user.id);
  res.json(toAuthUser(user));
});

router.get("/auth/me", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  res.json(toAuthUser(user));
});

router.delete("/auth/me", requireAuth, async (req: Request, res: Response): Promise<void> => {
  await revokeAllRefreshTokensForUser(req.userId!);
  await db.delete(usersTable).where(eq(usersTable.id, req.userId!));
  clearSessionCookies(res);
  res.sendStatus(204);
});

export default router;
