import { and, count, eq } from 'drizzle-orm';
import type { CreateUserRequest, UpdateUserProfileRequest, UserProfile } from '#contracts/user';
import { db } from '#database/index';
import { users } from '#database/schema';
import { hashPassword } from '#utils/password';

export interface UserAuthRecord {
  id: string;
  username: string;
  fullName: string;
  passwordHash: string;
  isAdmin: boolean;
}

const publicUserColumns = {
  id: users.id,
  username: users.username,
  fullName: users.fullName,
  isAdmin: users.isAdmin,
};

export async function listUsers(): Promise<UserProfile[]> {
  return db.select(publicUserColumns).from(users);
}

export async function getUserById(userId: string): Promise<UserProfile | null> {
  const [user] = await db.select(publicUserColumns).from(users).where(eq(users.id, userId)).limit(1);
  return user ?? null;
}

export async function getUserAuthByUsername(username: string): Promise<UserAuthRecord | null> {
  const [user] = await db
    .select({
      id: users.id,
      username: users.username,
      fullName: users.fullName,
      passwordHash: users.passwordHash,
      isAdmin: users.isAdmin,
    })
    .from(users)
    .where(eq(users.username, username))
    .limit(1);

  return user ?? null;
}

export async function createUser(input: CreateUserRequest, passwordOverride?: string): Promise<UserProfile> {
  const rawPassword = passwordOverride ?? input.password ?? 'change-me-default-password';

  const [created] = await db
    .insert(users)
    .values({
      username: input.username,
      fullName: input.fullName,
      passwordHash: hashPassword(rawPassword),
      isAdmin: false,
    })
    .returning(publicUserColumns);

  return created;
}

export async function updateUser(userId: string, input: UpdateUserProfileRequest): Promise<UserProfile | null> {
  const updates: Partial<typeof users.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.fullName !== undefined) {
    updates.fullName = input.fullName;
  }

  const [updated] = await db.update(users).set(updates).where(eq(users.id, userId)).returning(publicUserColumns);
  return updated ?? null;
}

export async function setUserAdmin(userId: string, isAdmin: boolean): Promise<UserProfile | 'LAST_ADMIN' | null> {
  if (!isAdmin) {
    const [target] = await db.select(publicUserColumns).from(users).where(eq(users.id, userId)).limit(1);
    if (!target) return null;

    if (target.isAdmin) {
      const [{ total }] = await db.select({ total: count() }).from(users).where(eq(users.isAdmin, true));

      if (total <= 1) {
        return 'LAST_ADMIN';
      }
    }
  }

  const [updated] = await db
    .update(users)
    .set({ isAdmin, updatedAt: new Date() })
    .where(eq(users.id, userId))
    .returning(publicUserColumns);

  return updated ?? null;
}

export async function deleteUser(userId: string): Promise<boolean | 'LAST_ADMIN'> {
  const [target] = await db.select(publicUserColumns).from(users).where(eq(users.id, userId)).limit(1);
  if (!target) return false;

  if (target.isAdmin) {
    const [{ total }] = await db
      .select({ total: count() })
      .from(users)
      .where(and(eq(users.isAdmin, true)));

    if (total <= 1) {
      return 'LAST_ADMIN';
    }
  }

  const [deleted] = await db.delete(users).where(eq(users.id, userId)).returning({ id: users.id });
  return Boolean(deleted);
}
