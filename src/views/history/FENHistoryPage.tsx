import type React from 'react';
import { memo, useMemo, useRef } from 'react';

import { getRouteSeo } from '@/config/seo/seoRoutes';
import { SOFTWARE_APP_SCHEMA } from '@/config/seo/seoSchemas';
import { t } from '@/lib/language/translate';
import { ConfirmationModal } from '@/modules/history/components/ConfirmationModal';
import { HistoryEntryEditor } from '@/modules/history/components/HistoryEntryEditor';
import { HistoryFilters } from '@/modules/history/components/HistoryFilters';
import { HistoryToolbar } from '@/modules/history/components/HistoryToolbar';
import pageStyles from '@/styles/layout/styles/page.module.scss';
import { PageSidebarLayout } from '@/ui/layout/Sidebar/PageSidebarLayout';
import { PageTabs } from '@/ui/layout/Sidebar/PageTabs';
import { Seo } from '@/ui/Seo';

import { FENHistoryEmptyState } from './components/FENHistoryEmptyState';
import { FENHistoryGrid } from './components/FENHistoryGrid';
import { FENHistorySkeleton } from './components/FENHistorySkeleton';
import { type TabType, useFENHistoryPage } from './hooks/useFENHistoryPage';
import styles from './styles/history-page.module.scss';
import { getHistoryGroups } from './utils/historyTabs';

const FENHistoryPage: React.FC = memo(() => {
  const {
    isHydrated,
    activeTab,
    setActiveTab,
    activeFilters,
    setActiveFilters,
    showDeleteModal,
    setShowDeleteModal,
    doNotAskAgain,
    handleDoNotAskAgainChange,
    handleConfirmDelete,
    lightSquare,
    darkSquare,
    pieceStyle,
    deleteTargetCount,
    handleLoad,
    handleDelete,
    handleToggleFavorite,
    handleReactivate,
    handleSelect,
    handleSelectAll,
    handleClearSelection,
    handleBulkFavorite,
    handleBulkArchive,
    handleBulkReactivate,
    handleBulkDelete,
    handleEdit,
    handleSaveMeta,
    resolveConflict,
    handleExport,
    handleImportFile,
    closeEditor,
    editingEntry,
    knownTags,
    statusMessage,
    selectedIds,
    counts,
    totalForTab,
    currentData,
    formatDate,
    formatTime
  } = useFENHistoryPage();

  const historyGroups = useMemo(
    () => getHistoryGroups(counts.active, counts.favorites, counts.archive),
    [counts.active, counts.favorites, counts.archive]
  );

  const importInputRef = useRef<HTMLInputElement>(null);

  const allSelectedFavorite =
    activeTab !== 'archive' &&
    currentData.every(
      (entry) => !selectedIds.has(entry.id) || entry.isFavorite
    );

  return (
    <div className={pageStyles.page}>
      <Seo {...getRouteSeo('/fen-history')} schema={SOFTWARE_APP_SCHEMA} />
      <h1 className="sr-only">{t('FEN History')}</h1>

      <PageSidebarLayout
        contentLabel={t('FEN History')}
        sidebar={
          <PageTabs
            groups={historyGroups}
            activeId={activeTab}
            onSelect={(id) => setActiveTab(id as TabType)}
            ariaLabel={t('History sections')}
          />
        }
      >
        <HistoryFilters
          filters={activeFilters}
          onFiltersChange={setActiveFilters}
          showStatus={activeTab === 'active'}
          tags={knownTags}
        />

        <HistoryToolbar
          activeTab={activeTab}
          total={totalForTab}
          shown={currentData.length}
          selectedCount={selectedIds.size}
          allFavorite={allSelectedFavorite}
          onSelectAll={handleSelectAll}
          onClearSelection={handleClearSelection}
          onFavorite={handleBulkFavorite}
          onArchive={handleBulkArchive}
          onReactivate={handleBulkReactivate}
          onDelete={handleBulkDelete}
          onExport={handleExport}
          onImport={() => importInputRef.current?.click()}
        />

        {statusMessage && (
          <p aria-live="polite" className={styles.status}>
            {statusMessage}
          </p>
        )}

        {!isHydrated ? (
          <FENHistorySkeleton />
        ) : currentData.length === 0 ? (
          <FENHistoryEmptyState activeTab={activeTab} />
        ) : (
          <FENHistoryGrid
            data={currentData}
            resetKey={`${activeTab}:${JSON.stringify(activeFilters)}`}
            selectedIds={selectedIds}
            activeTab={activeTab}
            lightSquare={lightSquare}
            darkSquare={darkSquare}
            pieceStyle={pieceStyle}
            formatDate={formatDate}
            formatTime={formatTime}
            handleReactivate={handleReactivate}
            handleDelete={handleDelete}
            handleLoad={handleLoad}
            handleToggleFavorite={handleToggleFavorite}
            handleSelect={handleSelect}
            handleEdit={handleEdit}
          />
        )}
      </PageSidebarLayout>

      <HistoryEntryEditor
        entry={editingEntry}
        knownTags={knownTags}
        onClose={closeEditor}
        onSave={handleSaveMeta}
        onResolveConflict={resolveConflict}
      />

      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        className={styles.fileInput}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void handleImportFile(file);
        }}
      />

      <ConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleConfirmDelete}
        title={t('Delete from Archive')}
        message={
          deleteTargetCount > 1
            ? t(
                'Permanently delete the selected positions ({count})? This action cannot be undone.',
                { count: deleteTargetCount }
              )
            : t(
                'Are you sure you want to permanently delete this position? This action cannot be undone.'
              )
        }
        confirmText={t('Delete')}
        doNotAskAgain={doNotAskAgain}
        onDoNotAskAgainChange={handleDoNotAskAgainChange}
      />
    </div>
  );
});

FENHistoryPage.displayName = 'FENHistoryPage';

export default FENHistoryPage;
