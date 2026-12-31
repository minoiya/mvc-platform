import { and, asc, count, desc, eq, gte, ilike, or } from 'drizzle-orm';
import type {
  CreateUserRequest,
  DataTableResponse,
  ListUsersDataTableQuery,
  UpdateUserProfileRequest,
  UserProfile,
} from '#contracts/user';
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

export interface RecentUserItem {
  id: string;
  username: string;
  fullName: string;
  isAdmin: boolean;
  createdAt: Date;
}

export interface DashboardStats {
  totalUsers: number;
  totalAdmins: number;
  newUsersLast7Days: number;
  recentUsers: RecentUserItem[];
}

const publicUserColumns = {
  id: users.id,
  username: users.username,
  fullName: users.fullName,
  isAdmin: users.isAdmin,
};

const orderColumnMap = {
  username: users.username,
  fullName: users.fullName,
  isAdmin: users.isAdmin,
  createdAt: users.createdAt,
} as const;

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

export async function listUsersDataTable(query: ListUsersDataTableQuery): Promise<DataTableResponse<UserProfile>> {
  const safeLength = Math.min(Math.max(query.length, 1), 100);
  const safeStart = Math.max(query.start, 0);

  const searchFilter = query.search
    ? or(ilike(users.username, `%${query.search}%`), ilike(users.fullName, `%${query.search}%`))
    : undefined;

  const orderColumn = orderColumnMap[query.orderBy ?? 'createdAt'];
  const orderExpr = query.orderDir === 'asc' ? asc(orderColumn) : desc(orderColumn);

  const [{ total }] = await db.select({ total: count() }).from(users);

  const [{ filtered }] = await db.select({ filtered: count() }).from(users).where(searchFilter);

  const data = await db
    .select({
      id: users.id,
      username: users.username,
      fullName: users.fullName,
      isAdmin: users.isAdmin,
    })
    .from(users)
    .where(searchFilter)
    .orderBy(orderExpr)
    .limit(safeLength)
    .offset(safeStart);

  return {
    draw: query.draw,
    recordsTotal: total,
    recordsFiltered: filtered,
    data,
  };
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [[totalResult], [adminResult], [recentCountResult], recentUsers] = await Promise.all([
    db.select({ total: count() }).from(users),
    db.select({ total: count() }).from(users).where(eq(users.isAdmin, true)),
    db.select({ total: count() }).from(users).where(gte(users.createdAt, sevenDaysAgo)),
    db
      .select({
        id: users.id,
        username: users.username,
        fullName: users.fullName,
        isAdmin: users.isAdmin,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt))
      .limit(5),
  ]);

  return {
    totalUsers: totalResult?.total ?? 0,
    totalAdmins: adminResult?.total ?? 0,
    newUsersLast7Days: recentCountResult?.total ?? 0,
    recentUsers,
  };
}
