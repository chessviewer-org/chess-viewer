import { logger } from '@/lib/platform/logger';

export function syncAccountHistory(): void {
  void import('@/modules/history/sync/cloudSync')
    .then(({ scheduleCloudSync }) => scheduleCloudSync(0))
    .catch((error: unknown) =>
      logger.error('History sync could not start:', error)
    );
}
