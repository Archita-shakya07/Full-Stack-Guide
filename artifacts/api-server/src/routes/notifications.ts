import { Router, type IRouter, type Request, type Response } from "express";
import { and, eq, lt, desc, sql } from "drizzle-orm";
import { db, notificationsTable, usersTable, postsTable } from "@workspace/db";
import { requireAuth } from "../middleware/auth";

const router: IRouter = Router();

router.get("/notifications", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const rawCursor = req.query["cursor"];
  const rawLimit = req.query["limit"];
  const cursor = typeof rawCursor === "string" && rawCursor.length > 0 ? Number(rawCursor) : undefined;
  const limitParam = typeof rawLimit === "string" && rawLimit.length > 0 ? Number(rawLimit) : 20;
  const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 50) : 20;

  const conditions = [eq(notificationsTable.userId, req.userId!)];
  if (cursor !== undefined) conditions.push(lt(notificationsTable.id, cursor));

  const rows = await db
    .select({
      id: notificationsTable.id,
      type: notificationsTable.type,
      read: notificationsTable.read,
      createdAt: notificationsTable.createdAt,
      actorId: usersTable.id,
      actorUsername: usersTable.username,
      actorName: usersTable.name,
      actorAvatarUrl: usersTable.avatarUrl,
      postId: postsTable.id,
      postImageUrl: postsTable.imageUrl,
    })
    .from(notificationsTable)
    .innerJoin(usersTable, eq(usersTable.id, notificationsTable.actorId))
    .leftJoin(postsTable, eq(postsTable.id, notificationsTable.postId))
    .where(and(...conditions))
    .orderBy(desc(notificationsTable.id))
    .limit(limit + 1);

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  res.json({
    items: page.map((r) => ({
      id: r.id,
      type: r.type,
      actor: { id: r.actorId, username: r.actorUsername, name: r.actorName, avatarUrl: r.actorAvatarUrl },
      post: r.postId !== null ? { id: r.postId, imageUrl: r.postImageUrl } : null,
      read: r.read,
      createdAt: r.createdAt,
    })),
    nextCursor: hasMore ? page[page.length - 1]!.id : null,
  });
});

router.get("/notifications/unread-count", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notificationsTable)
    .where(and(eq(notificationsTable.userId, req.userId!), eq(notificationsTable.read, false)));

  res.json({ count: row?.count ?? 0 });
});

router.post("/notifications/read-all", requireAuth, async (req: Request, res: Response): Promise<void> => {
  await db
    .update(notificationsTable)
    .set({ read: true })
    .where(and(eq(notificationsTable.userId, req.userId!), eq(notificationsTable.read, false)));

  res.sendStatus(204);
});

export default router;
