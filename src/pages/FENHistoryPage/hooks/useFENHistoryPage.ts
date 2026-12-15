import { useCallback, useState } from 'react';
import { useLocation } from 'wouter';

import type { HistoryFilterState } from '@/components/features/History';
import {
  formatDate,
  formatTime
} from '@/pages/FENHistoryPage/utils/formatTimestamp';
import { useEscapeKey } from '@/shared/hooks/useKeyboard';
import type { HistoryFilters } from '@/shared/types';
import { isFairyFEN } from '@/shared/utils/fenParser';

import { useArchiveDeletion } from './useArchiveDeletion';
import { useFENHistory } from './useFENHistory';
import { useHistoryColors } from './useHistoryColors';
import { useHistorySelection } from './useHistorySelection';
import { useHistoryStats } from './useHistoryStats';
import { useHistoryTransfer } from './useHistoryTransfer';

export type TabType = 'active' | 'favorites' | 'archive';

export const useFENHistoryPage = () => {
  const [, navigate] = useLocation();
  const [activeTab, setActiveTabState] = useState<TabType>('active');
  const [filters, setFilters] = useState<HistoryFilterState>({});
  const [favoritesFilters, setFavoritesFilters] = useState<HistoryFilterState>(
    {}
  );
  const [archiveFilters, setArchiveFilters] = useState<HistoryFilterState>({});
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
