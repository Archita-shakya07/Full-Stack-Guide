import { Router, type IRouter, type Request, type Response } from "express";
import { and, eq, lt, sql, desc, ne } from "drizzle-orm";
import { db, usersTable, followsTable } from "@workspace/db";
import { UpdateCurrentUserBody } from "@workspace/api-zod";
import { requireAuth, attachUser } from "../middleware/auth";
import { fetchPostPage } from "../lib/postQueries";
import { postsTable } from "@workspace/db";

const router: IRouter = Router();

function parseCursorLimit(req: Request): { cursor?: number; limit: number } {
  const rawCursor = req.query["cursor"];
  const rawLimit = req.query["limit"];
  const cursor = typeof rawCursor === "string" && rawCursor.length > 0 ? Number(rawCursor) : undefined;
  const limit = typeof rawLimit === "string" && rawLimit.length > 0 ? Number(rawLimit) : 20;
  return { cursor, limit: Number.isFinite(limit) && limit > 0 ? Math.min(limit, 50) : 20 };
}

async function toUserSummary(userId: number) {
  const [user] = await db
    .select({ id: usersTable.id, username: usersTable.username, name: usersTable.name, avatarUrl: usersTable.avatarUrl })
    .from(usersTable)
    .where(eq(usersTable.id, userId));
  return user ?? null;
}

router.get("/users/suggestions", attachUser, async (req: Request, res: Response): Promise<void> => {
  const viewerId = req.userId ?? -1;
  const rawLimit = req.query["limit"];
  const limit = typeof rawLimit === "string" && rawLimit.length > 0 ? Math.min(Number(rawLimit) || 8, 50) : 8;

  const rows = await db
    .select({ id: usersTable.id, username: usersTable.username, name: usersTable.name, avatarUrl: usersTable.avatarUrl })
    .from(usersTable)
    .where(
      and(
        ne(usersTable.id, viewerId),
        sql`not exists(select 1 from ${followsTable} where ${followsTable.followerId} = ${viewerId} and ${followsTable.followingId} = ${usersTable.id})`,
      ),
    )
    .orderBy(desc(usersTable.id))
    .limit(limit);

  res.json(rows);
});

router.patch("/users/me", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const parsed = UpdateCurrentUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [user] = await db.update(usersTable).set(parsed.data).where(eq(usersTable.id, req.userId!)).returning();
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  res.json(await buildUserProfile(user.id, req.userId));
});

async function buildUserProfile(targetUserId: number, viewerId: number | undefined) {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, targetUserId));
  if (!user) return null;

  const [postCountRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(postsTable)
    .where(eq(postsTable.userId, targetUserId));
  const [followerCountRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(followsTable)
    .where(eq(followsTable.followingId, targetUserId));
  const [followingCountRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(followsTable)
    .where(eq(followsTable.followerId, targetUserId));

  let isFollowedByCurrentUser = false;
  if (viewerId !== undefined) {
    const [row] = await db
      .select({ id: followsTable.id })
      .from(followsTable)
      .where(and(eq(followsTable.followerId, viewerId), eq(followsTable.followingId, targetUserId)));
    isFollowedByCurrentUser = !!row;
  }

  return {
    id: user.id,
    username: user.username,
    name: user.name,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    location: user.location,
    createdAt: user.createdAt,
    postCount: postCountRow?.count ?? 0,
    followerCount: followerCountRow?.count ?? 0,
    followingCount: followingCountRow?.count ?? 0,
    isFollowedByCurrentUser,
    isCurrentUser: viewerId === targetUserId,
  };
}

router.get("/users/:username", attachUser, async (req: Request, res: Response): Promise<void> => {
  const username = Array.isArray(req.params.username) ? req.params.username[0] : req.params.username;
  const [user] = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.username, username!));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const profile = await buildUserProfile(user.id, req.userId);
  res.json(profile);
});

router.post("/users/:username/follow", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const username = Array.isArray(req.params.username) ? req.params.username[0] : req.params.username;
  const [target] = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.username, username!));
  if (!target) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  if (target.id === req.userId) {
    res.status(400).json({ error: "Cannot follow yourself" });
    return;
  }

  await db
    .insert(followsTable)
    .values({ followerId: req.userId!, followingId: target.id })
    .onConflictDoNothing();

  const actor = await toUserSummary(req.userId!);
  if (actor) {
    const { notificationsTable } = await import("@workspace/db");
    await db.insert(notificationsTable).values({
      userId: target.id,
      actorId: req.userId!,
      type: "follow",
      postId: null,
    });
  }

  res.sendStatus(204);
});

router.delete("/users/:username/follow", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const username = Array.isArray(req.params.username) ? req.params.username[0] : req.params.username;
  const [target] = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.username, username!));
  if (!target) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  await db
    .delete(followsTable)
    .where(and(eq(followsTable.followerId, req.userId!), eq(followsTable.followingId, target.id)));

  res.sendStatus(204);
});

router.get("/users/:username/followers", async (req: Request, res: Response): Promise<void> => {
  const username = Array.isArray(req.params.username) ? req.params.username[0] : req.params.username;
  const [target] = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.username, username!));
  if (!target) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const { cursor, limit } = parseCursorLimit(req);

  const conditions = [eq(followsTable.followingId, target.id)];
  if (cursor !== undefined) conditions.push(lt(followsTable.id, cursor));

  const rows = await db
    .select({
      followId: followsTable.id,
      id: usersTable.id,
      username: usersTable.username,
      name: usersTable.name,
      avatarUrl: usersTable.avatarUrl,
    })
    .from(followsTable)
    .innerJoin(usersTable, eq(usersTable.id, followsTable.followerId))
    .where(and(...conditions))
    .orderBy(desc(followsTable.id))
    .limit(limit + 1);

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  res.json({
    items: page.map((r) => ({ id: r.id, username: r.username, name: r.name, avatarUrl: r.avatarUrl })),
    nextCursor: hasMore ? page[page.length - 1]!.followId : null,
  });
});

router.get("/users/:username/following", async (req: Request, res: Response): Promise<void> => {
  const username = Array.isArray(req.params.username) ? req.params.username[0] : req.params.username;
  const [target] = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.username, username!));
  if (!target) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const { cursor, limit } = parseCursorLimit(req);

  const conditions = [eq(followsTable.followerId, target.id)];
  if (cursor !== undefined) conditions.push(lt(followsTable.id, cursor));

  const rows = await db
    .select({
      followId: followsTable.id,
      id: usersTable.id,
      username: usersTable.username,
      name: usersTable.name,
      avatarUrl: usersTable.avatarUrl,
    })
    .from(followsTable)
    .innerJoin(usersTable, eq(usersTable.id, followsTable.followingId))
    .where(and(...conditions))
    .orderBy(desc(followsTable.id))
    .limit(limit + 1);

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  res.json({
    items: page.map((r) => ({ id: r.id, username: r.username, name: r.name, avatarUrl: r.avatarUrl })),
    nextCursor: hasMore ? page[page.length - 1]!.followId : null,
  });
});

router.get("/users/:username/posts", attachUser, async (req: Request, res: Response): Promise<void> => {
  const username = Array.isArray(req.params.username) ? req.params.username[0] : req.params.username;
  const [target] = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.username, username!));
  if (!target) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const { cursor, limit } = parseCursorLimit(req);
  const page = await fetchPostPage({
    currentUserId: req.userId,
    where: eq(postsTable.userId, target.id),
    cursor,
    limit,
  });

  res.json(page);
});

export default router;
