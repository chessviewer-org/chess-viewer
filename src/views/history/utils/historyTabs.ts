import { Clock, Inbox, Star } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import type { PageTabGroup } from '@/ui/layout/Sidebar/PageTabs';

export const getHistoryGroups = (
  activeCount: number,
  favoritesCount: number,
  archiveCount: number
): PageTabGroup[] => [
  {
    items: [
      {
        id: 'active',
        label: t('Active ({count})', { count: activeCount }),
        icon: Clock
      },
      {
        id: 'favorites',
        label: t('Favorites ({count})', { count: favoritesCount }),
        icon: Star
      },
      {
        id: 'archive',
        label: t('Archive ({count})', { count: archiveCount }),
        icon: Inbox
      }
    ]
  }
];
