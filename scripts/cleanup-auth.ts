import 'dotenv/config';
import { closeDatabase } from '#database/index';
import { cleanupExpiredAuthRecords } from '#services/auth';
import { logger } from '#utils/logger';

async function run(): Promise<void> {
  const result = await cleanupExpiredAuthRecords();
  logger.info(result, 'expired auth records cleaned up');
}

run()
  .catch((err) => {
    logger.error({ err }, 'failed to clean up expired auth records');
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase();
  });
