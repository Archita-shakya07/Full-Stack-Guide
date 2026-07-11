import { Router, type IRouter, type Request, type Response } from "express";
import { and, eq, lt, desc } from "drizzle-orm";
import { db, postsTable, usersTable, likesTable, bookmarksTable, commentsTable, notificationsTable } from "@workspace/db";
import { CreatePostBody, CreateCommentBody } from "@workspace/api-zod";
import { requireAuth, attachUser } from "../middleware/auth";
import { fetchPostPage, postSelection, mapPostRow } from "../lib/postQueries";

const router: IRouter = Router();

function parseCursorLimit(req: Request): { cursor?: number; limit: number } {
  const rawCursor = req.query["cursor"];
  const rawLimit = req.query["limit"];
  const cursor = typeof rawCursor === "string" && rawCursor.length > 0 ? Number(rawCursor) : undefined;
  const limit = typeof rawLimit === "string" && rawLimit.length > 0 ? Number(rawLimit) : 20;
  return { cursor, limit: Number.isFinite(limit) && limit > 0 ? Math.min(limit, 50) : 20 };
}

function parseIdParam(req: Request): number | null {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = Number(raw);
  return Number.isInteger(id) ? id : null;
}

router.get("/posts/feed", attachUser, async (req: Request, res: Response): Promise<void> => {
  const { cursor, limit } = parseCursorLimit(req);
  const page = await fetchPostPage({ currentUserId: req.userId, cursor, limit });
  res.json(page);
});

router.get("/posts/bookmarked", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const { cursor, limit } = parseCursorLimit(req);
  const viewerId = req.userId!;

  const conditions = [eq(bookmarksTable.userId, viewerId)];
  if (cursor !== undefined) conditions.push(lt(bookmarksTable.id, cursor));

  const rows = await db
    .select({ ...postSelection(viewerId), bookmarkId: bookmarksTable.id })
    .from(bookmarksTable)
    .innerJoin(postsTable, eq(postsTable.id, bookmarksTable.postId))
    .innerJoin(usersTable, eq(usersTable.id, postsTable.userId))
    .where(and(...conditions))
    .orderBy(desc(bookmarksTable.id))
    .limit(limit + 1);

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  res.json({
    items: page.map(mapPostRow),
    nextCursor: hasMore ? page[page.length - 1]!.bookmarkId : null,
  });
});

router.post("/posts", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const parsed = CreatePostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [post] = await db
    .insert(postsTable)
    .values({ userId: req.userId!, imageUrl: parsed.data.imageUrl, caption: parsed.data.caption })
    .returning();

  if (!post) {
    res.status(500).json({ error: "Failed to create post" });
    return;
  }

  const page = await fetchPostPage({ currentUserId: req.userId, cursor: post.id + 1, limit: 1 });
  res.status(201).json(page.items[0]);
});

router.get("/posts/:id", attachUser, async (req: Request, res: Response): Promise<void> => {
  const id = parseIdParam(req);
  if (id === null) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  const page = await fetchPostPage({ currentUserId: req.userId, cursor: id + 1, limit: 1 });
  const post = page.items[0];
  if (!post || post.id !== id) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  res.json(post);
});

router.delete("/posts/:id", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const id = parseIdParam(req);
  if (id === null) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  const [post] = await db.select().from(postsTable).where(eq(postsTable.id, id));
  if (!post) {
    res.status(404).json({ error: "Post not found" });
    return;
  }
  if (post.userId !== req.userId) {
    res.status(403).json({ error: "Not the owner of this post" });
    return;
  }

  await db.delete(postsTable).where(eq(postsTable.id, id));
  res.sendStatus(204);
});

router.post("/posts/:id/like", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const id = parseIdParam(req);
  if (id === null) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  const [post] = await db.select().from(postsTable).where(eq(postsTable.id, id));
  if (!post) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  const inserted = await db
    .insert(likesTable)
    .values({ postId: id, userId: req.userId! })
    .onConflictDoNothing()
    .returning();

  if (inserted.length > 0 && post.userId !== req.userId) {
    await db.insert(notificationsTable).values({
      userId: post.userId,
      actorId: req.userId!,
      type: "like",
      postId: id,
    });
  }

  res.sendStatus(204);
});

router.delete("/posts/:id/like", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const id = parseIdParam(req);
  if (id === null) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  await db.delete(likesTable).where(and(eq(likesTable.postId, id), eq(likesTable.userId, req.userId!)));
  res.sendStatus(204);
});

router.post("/posts/:id/bookmark", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const id = parseIdParam(req);
  if (id === null) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  const [post] = await db.select({ id: postsTable.id }).from(postsTable).where(eq(postsTable.id, id));
  if (!post) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  await db.insert(bookmarksTable).values({ postId: id, userId: req.userId! }).onConflictDoNothing();
  res.sendStatus(204);
});

router.delete("/posts/:id/bookmark", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const id = parseIdParam(req);
  if (id === null) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  await db.delete(bookmarksTable).where(and(eq(bookmarksTable.postId, id), eq(bookmarksTable.userId, req.userId!)));
  res.sendStatus(204);
});

router.get("/posts/:id/comments", async (req: Request, res: Response): Promise<void> => {
  const id = parseIdParam(req);
  if (id === null) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  const [post] = await db.select({ id: postsTable.id }).from(postsTable).where(eq(postsTable.id, id));
  if (!post) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  const { cursor, limit } = parseCursorLimit(req);
  const conditions = [eq(commentsTable.postId, id)];
  if (cursor !== undefined) conditions.push(lt(commentsTable.id, cursor));

  const rows = await db
    .select({
      id: commentsTable.id,
      content: commentsTable.content,
      createdAt: commentsTable.createdAt,
      authorId: usersTable.id,
      authorUsername: usersTable.username,
      authorName: usersTable.name,
      authorAvatarUrl: usersTable.avatarUrl,
    })
    .from(commentsTable)
    .innerJoin(usersTable, eq(usersTable.id, commentsTable.userId))
    .where(and(...conditions))
    .orderBy(desc(commentsTable.id))
    .limit(limit + 1);

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  res.json({
    items: page.map((r) => ({
      id: r.id,
      author: { id: r.authorId, username: r.authorUsername, name: r.authorName, avatarUrl: r.authorAvatarUrl },
      content: r.content,
      createdAt: r.createdAt,
    })),
    nextCursor: hasMore ? page[page.length - 1]!.id : null,
  });
});

router.post("/posts/:id/comments", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const id = parseIdParam(req);
  if (id === null) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  const [post] = await db.select().from(postsTable).where(eq(postsTable.id, id));
  if (!post) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  const parsed = CreateCommentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [comment] = await db
    .insert(commentsTable)
    .values({ postId: id, userId: req.userId!, content: parsed.data.content })
    .returning();

  if (!comment) {
    res.status(500).json({ error: "Failed to create comment" });
    return;
  }

  if (post.userId !== req.userId) {
    await db.insert(notificationsTable).values({
      userId: post.userId,
      actorId: req.userId!,
      type: "comment",
      postId: id,
    });
  }

  const [author] = await db
    .select({ id: usersTable.id, username: usersTable.username, name: usersTable.name, avatarUrl: usersTable.avatarUrl })
    .from(usersTable)
    .where(eq(usersTable.id, req.userId!));

  res.status(201).json({
    id: comment.id,
    author,
    content: comment.content,
    createdAt: comment.createdAt,
  });
});

router.delete("/comments/:id", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const id = parseIdParam(req);
  if (id === null) {
    res.status(404).json({ error: "Comment not found" });
    return;
  }

  const [comment] = await db.select().from(commentsTable).where(eq(commentsTable.id, id));
  if (!comment) {
    res.status(404).json({ error: "Comment not found" });
    return;
  }
  if (comment.userId !== req.userId) {
    res.status(403).json({ error: "Not the owner of this comment" });
    return;
  }

  await db.delete(commentsTable).where(eq(commentsTable.id, id));
  res.sendStatus(204);
});

export default router;
