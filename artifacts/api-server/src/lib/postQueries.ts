import { and, desc, eq, lt, sql, type SQL } from "drizzle-orm";
import { db, postsTable, usersTable, likesTable, commentsTable, bookmarksTable } from "@workspace/db";

export interface PostRow {
  id: number;
  imageUrl: string;
  caption: string | null;
  createdAt: Date;
  authorId: number;
  authorUsername: string;
  authorName: string;
  authorAvatarUrl: string | null;
  likeCount: number;
  commentCount: number;
  isLiked: boolean;
  isBookmarked: boolean;
}

export function postSelection(currentUserId: number | undefined) {
  const viewerId = currentUserId ?? -1;
  return {
    id: postsTable.id,
    imageUrl: postsTable.imageUrl,
    caption: postsTable.caption,
    createdAt: postsTable.createdAt,
    authorId: usersTable.id,
    authorUsername: usersTable.username,
    authorName: usersTable.name,
    authorAvatarUrl: usersTable.avatarUrl,
    likeCount: sql<number>`(select count(*)::int from ${likesTable} where ${likesTable.postId} = ${postsTable.id})`,
    commentCount: sql<number>`(select count(*)::int from ${commentsTable} where ${commentsTable.postId} = ${postsTable.id})`,
    isLiked: sql<boolean>`exists(select 1 from ${likesTable} where ${likesTable.postId} = ${postsTable.id} and ${likesTable.userId} = ${viewerId})`,
    isBookmarked: sql<boolean>`exists(select 1 from ${bookmarksTable} where ${bookmarksTable.postId} = ${postsTable.id} and ${bookmarksTable.userId} = ${viewerId})`,
  };
}

export function mapPostRow(row: PostRow) {
  return {
    id: row.id,
    author: {
      id: row.authorId,
      username: row.authorUsername,
      name: row.authorName,
      avatarUrl: row.authorAvatarUrl,
    },
    imageUrl: row.imageUrl,
    caption: row.caption,
    createdAt: row.createdAt,
    likeCount: row.likeCount,
    commentCount: row.commentCount,
    isLiked: row.isLiked,
    isBookmarked: row.isBookmarked,
  };
}

/** Fetches a page of posts matching an optional extra where clause, newest first, by id cursor. */
export async function fetchPostPage(opts: {
  currentUserId: number | undefined;
  where?: SQL;
  cursor?: number;
  limit: number;
}) {
  const { currentUserId, where, cursor, limit } = opts;

  const conditions = [where, cursor !== undefined ? lt(postsTable.id, cursor) : undefined].filter(
    (c): c is SQL => c !== undefined,
  );

  const rows = await db
    .select(postSelection(currentUserId))
    .from(postsTable)
    .innerJoin(usersTable, eq(usersTable.id, postsTable.userId))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(postsTable.id))
    .limit(limit + 1);

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  return {
    items: page.map(mapPostRow),
    nextCursor: hasMore ? page[page.length - 1]!.id : null,
  };
}
