import { isFairyFEN } from 'problemist/fairy';
import { useCallback, useState } from 'react';

import { useEscapeKey } from '@/lib/hooks/useKeyboard';
import { oneOf, recordOf, useViewState } from '@/lib/hooks/useViewState';
import { useNavigate } from '@/lib/routing/hooks/useRouting';
import type { HistoryFilters } from '@/lib/types';
import type { HistoryFilterState } from '@/modules/history/components/HistoryFilters';
import { formatDate, formatTime } from '@/views/history/utils/formatTimestamp';

import { useArchiveDeletion } from './useArchiveDeletion';
import { useFENHistory } from './useFENHistory';
import { useHistoryColors } from './useHistoryColors';
import { useHistorySelection } from './useHistorySelection';
import { useHistoryStats } from './useHistoryStats';
import { useHistoryTransfer } from './useHistoryTransfer';

const historyTab = oneOf(['active', 'favorites', 'archive'], 'active');
export type TabType = ReturnType<typeof historyTab>;

const NO_FILTERS: HistoryFilterState = {};
const TEXT_FILTERS = [
  'fenSearch',
  'status',
  'source',
  'kind',
  'tag',
  'sort'
] as const;
const DATE_FILTERS = ['dateFrom', 'dateTo'] as const;

function historyFilters(stored: unknown): HistoryFilterState {
  const values = recordOf(stored);
  const kept = [
    ...TEXT_FILTERS.filter((name) => typeof values[name] === 'string'),
    ...DATE_FILTERS.filter((name) => Number.isFinite(values[name]))
  ];
  return kept.length > 0
    ? Object.fromEntries(kept.map((name) => [name, values[name]]))
    : NO_FILTERS;
}

const useStoredFilters = (tab: TabType) =>
  useViewState(`cv_history_filters_${tab}`, NO_FILTERS, historyFilters);

export const useFENHistoryPage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTabState] = useViewState(
    'cv_history_tab',
    'active',
    historyTab
  );
  const [filters, setFilters] = useStoredFilters('active');
  const [favoritesFilters, setFavoritesFilters] = useStoredFilters('favorites');
  const [archiveFilters, setArchiveFilters] = useStoredFilters('archive');
  const [editingId, setEditingId] = useState<number | null>(null);

  const {
    isHydrated,
    fenHistory,
    rawHistory,
    rawArchive,
    archive,
    setFavorite,
    updateMeta,
    resolveConflict,
    importEntries,
    reactivateArchivedEntries,
    deleteFromArchive,
    archiveHistoryEntries
  } = useFENHistory(
    filters as HistoryFilters,
    archiveFilters as HistoryFilters
  );

  const colors = useHistoryColors();

  const { favoritesData, counts, knownTags } = useHistoryStats(
    rawHistory,
    rawArchive,
    favoritesFilters as HistoryFilters
  );

  const currentData =
    activeTab === 'archive'
      ? archive
      : activeTab === 'favorites'
        ? favoritesData
        : fenHistory;

  const totalForTab =
    activeTab === 'archive' ? counts.archive : counts[activeTab];

  const selection = useHistorySelection(currentData);
  const { selectedIds } = selection;
  const deletion = useArchiveDeletion(deleteFromArchive, selection.clear);
  const transfer = useHistoryTransfer({
    entries: currentData,
    selectedIds,
    onImport: (entries) => {
      importEntries(entries);
      setActiveTab('active');
    }
  });

  const editingEntry =
    editingId === null
      ? null
      : ([...rawHistory, ...rawArchive].find((e) => e.id === editingId) ??
        null);

  function setActiveTab(tab: TabType) {
    setActiveTabState(tab);
    selection.clear();
  }

  function handleLoad(fen: string) {
    navigate(
      isFairyFEN(fen)
        ? `/fairy-chess#position=${encodeURIComponent(fen)}`
        : `/#position=${encodeURIComponent(fen)}`
    );
  }

  function handleDelete(id: number) {
    if (activeTab === 'archive') deletion.request([id]);
    else archiveHistoryEntries([id]);
  }

  function handleToggleFavorite(id: number) {
    const entry = rawHistory.find((e) => e.id === id);
    if (entry) setFavorite([id], !entry.isFavorite);
  }

  function handleReactivate(id: number) {
    reactivateArchivedEntries([id]);
    setActiveTab('active');
  }

  function handleBulkFavorite() {
    const ids = [...selectedIds];
    const allFavorite = ids.every(
      (id) => rawHistory.find((entry) => entry.id === id)?.isFavorite
    );
    setFavorite(ids, !allFavorite);
  }

  function handleBulkArchive() {
    archiveHistoryEntries([...selectedIds]);
    selection.clear();
  }

  function handleBulkReactivate() {
    reactivateArchivedEntries([...selectedIds]);
    setActiveTab('active');
  }

  const handleEdit = useCallback((id: number) => setEditingId(id), []);

  useEscapeKey(() => {
    if (editingId !== null) setEditingId(null);
    else if (deletion.showModal) deletion.setShowModal(false);
    else if (selection.hasSelection) selection.clear();
    else window.history.back();
  });

  const activeFilters =
    activeTab === 'archive'
      ? archiveFilters
      : activeTab === 'favorites'
        ? favoritesFilters
        : filters;
  const setActiveFilters =
    activeTab === 'archive'
      ? setArchiveFilters
      : activeTab === 'favorites'
        ? setFavoritesFilters
        : setFilters;

  return {
    isHydrated,
    activeTab,
    setActiveTab,
    activeFilters,
    setActiveFilters,
    showDeleteModal: deletion.showModal,
    setShowDeleteModal: deletion.setShowModal,
    deleteTargetCount: deletion.targetCount,
    doNotAskAgain: deletion.doNotAskAgain,
    handleDoNotAskAgainChange: deletion.changeDoNotAskAgain,
    handleConfirmDelete: deletion.confirm,
    ...colors,
    handleLoad,
    handleDelete,
    handleToggleFavorite,
    handleReactivate,
    handleSelect: selection.toggle,
    handleSelectAll: selection.selectAll,
    handleClearSelection: selection.clear,
    handleBulkFavorite,
    handleBulkArchive,
    handleBulkReactivate,
    handleBulkDelete: () => deletion.request([...selectedIds]),
    handleEdit,
    handleSaveMeta: updateMeta,
    resolveConflict,
    handleExport: transfer.exportHistory,
    handleImportFile: transfer.importHistoryFile,
    closeEditor: () => setEditingId(null),
    editingEntry,
    knownTags,
    statusMessage: transfer.statusMessage,
    selectedIds,
    counts,
    totalForTab,
    currentData,
    formatDate,
    formatTime
  };
};
