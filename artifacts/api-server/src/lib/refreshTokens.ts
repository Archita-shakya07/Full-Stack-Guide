import { createHash } from "crypto";
import { eq } from "drizzle-orm";
import { db, refreshTokensTable } from "@workspace/db";
import { REFRESH_TOKEN_TTL_SECONDS } from "./auth";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function storeRefreshToken(userId: number, token: string): Promise<void> {
  await db.insert(refreshTokensTable).values({
    userId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000),
    revoked: false,
  });
}

/** Returns true if the refresh token is a known, unrevoked, unexpired token. */
export async function isRefreshTokenValid(token: string): Promise<boolean> {
  const [row] = await db
    .select()
    .from(refreshTokensTable)
    .where(eq(refreshTokensTable.tokenHash, hashToken(token)));

  if (!row || row.revoked) {
    return false;
  }

  return row.expiresAt.getTime() > Date.now();
}

export async function revokeRefreshToken(token: string): Promise<void> {
  await db
    .update(refreshTokensTable)
    .set({ revoked: true })
    .where(eq(refreshTokensTable.tokenHash, hashToken(token)));
}

export async function revokeAllRefreshTokensForUser(userId: number): Promise<void> {
  await db.update(refreshTokensTable).set({ revoked: true }).where(eq(refreshTokensTable.userId, userId));
}
