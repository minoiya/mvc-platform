import 'dotenv/config';
import { eq } from 'drizzle-orm';
import { closeDatabase, db } from '#database/index';
import { users } from '#database/schema';
import { hashPassword } from '#utils/password';

async function seedAdmin(): Promise<void> {
  const username = (process.env.SEED_ADMIN_USERNAME ?? 'admin').trim();
  const fullName = (process.env.SEED_ADMIN_FULL_NAME ?? 'Administrator').trim();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!password) {
    throw new Error('SEED_ADMIN_PASSWORD is required to run user.seeder.ts');
  }

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.username, username)).limit(1);

  if (existing.length > 0) {
    console.log(`Admin user "${username}" already exists, skipping.`);
    return;
  }

  await db.insert(users).values({
    username,
    fullName,
    passwordHash: hashPassword(password),
    isAdmin: true,
  });

  console.log(`Admin user "${username}" seeded successfully.`);
}

seedAdmin()
  .catch((err) => {
    console.error('Failed to seed admin user:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase();
  });
