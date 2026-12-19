import { Clock, Inbox, Star } from '@/assets/icons';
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
        label: `Active (${activeCount})`,
        icon: Clock
      },
      {
        id: 'favorites',
        label: `Favorites (${favoritesCount})`,
        icon: Star
      },
      {
        id: 'archive',
        label: `Archive (${archiveCount})`,
        icon: Inbox
      }
    ]
  }
];
