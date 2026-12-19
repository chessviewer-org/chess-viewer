import type { SquarePattern } from '@chessviewer-org/chess-viewer';
import { memo, useCallback, useRef, useState } from 'react';

import { X } from '@/assets/icons';
import { usePagination } from '@/lib/hooks/usePagination';
import styles from '@/modules/appearance/ColorPicker/styles/color-picker.module.scss';
import { useSquarePatternSetting } from '@/modules/appearance/hooks/useSquarePattern';
import { useThemePresets } from '@/modules/appearance/hooks/useTheme';
import { Pagination } from '@/ui/Pagination/Pagination';
import { Switch } from '@/ui/Switch';

import { ColorPickerPanel } from './ColorPickerPanel';
import { useResponsiveGrid } from './hooks/useResponsiveGrid';
import { ThemeTabs } from './ThemeTabs';
import { ThemeTileGrid } from './ThemeTileGrid';
import {
  BUILT_IN_TILES,
  customTile,
  DEFAULT_DARK,
  DEFAULT_LIGHT,
  findDuplicatePair,
  nextCustomName,
  type SaveTarget
} from './themeTiles';

interface BoardThemePickerProps {
  lightSquare: string;
  darkSquare: string;
  onApply: (light: string, dark: string) => void;
  maxRows?: number;
  patternSetting?: readonly [SquarePattern, (pattern: SquarePattern) => void];
}

export const BoardThemePicker = memo(function BoardThemePicker({
  lightSquare,
  darkSquare,
  onApply,
  maxRows,
  patternSetting
}: BoardThemePickerProps) {
  const { customPresets, savePreset, deletePreset, updatePreset } =
    useThemePresets();
  const globalPatternSetting = useSquarePatternSetting();
  const [squarePattern, setSquarePattern] =
    patternSetting ?? globalPatternSetting;

  const [tab, setTab] = useState<'main' | 'custom'>('main');
  const [saveTarget, setSaveTarget] = useState<SaveTarget | null>(null);
  const [saveError, setSaveError] = useState('');
  const returnToPageRef = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const { cols, rows } = useResponsiveGrid(containerRef, maxRows);
  const perPage = rows * cols;

  const allTiles = [...BUILT_IN_TILES, ...customPresets.map(customTile)];
  const {
    page,
    pageCount,
    goTo: goToPage,
    swipeHandlers
  } = usePagination(allTiles.length + 1, perPage);
  const pageTiles = allTiles.slice(page * perPage, (page + 1) * perPage);

  const currentPair = {
    name: '',
    light: lightSquare || DEFAULT_LIGHT,
    dark: darkSquare || DEFAULT_DARK
  };

  const handleSaveCustom = useCallback(
    (name: string, light: string, dark: string) => {
      const editingId = saveTarget?.id;

      if (editingId === undefined) {
        const duplicate = findDuplicatePair(light, dark, customPresets);
        if (duplicate) {
          setSaveError(`This color pair already exists: "${duplicate.name}"`);
          return;
        }
      }

      const finalName = name || nextCustomName(customPresets);
      if (editingId !== undefined) {
        updatePreset(editingId, { name: finalName, light, dark });
      } else {
        savePreset(finalName, light, dark);
        onApply(light, dark);
      }
      setSaveTarget(null);
      setSaveError('');
      setTab('main');
    },
    [saveTarget, customPresets, savePreset, updatePreset, onApply]
  );

  const startAdd = () => {
    returnToPageRef.current = page;
    setTab('custom');
    setSaveTarget(currentPair);
  };

  const closeEditor = () => {
    setSaveTarget(null);
    setSaveError('');
    goToPage(returnToPageRef.current);
    setTab('main');
  };

  return (
    <div ref={containerRef} className={styles['pickerContainer']}>
      <ThemeTabs
        active={tab}
        hidden={saveTarget !== null}
        onSelect={(id) => {
          setTab(id);
          setSaveTarget(null);
          if (id === 'main') goToPage(0);
        }}
      />

      {tab === 'main' ? (
        <ThemeTileGrid
          tiles={pageTiles}
          cols={cols}
          lightSquare={lightSquare}
          darkSquare={darkSquare}
          showAdd={page === pageCount - 1}
          swipeHandlers={swipeHandlers}
          onApply={onApply}
          onEdit={(tile) => {
            setTab('custom');
            setSaveTarget({
              id: tile.custom!,
              name: tile.name,
              light: tile.light,
              dark: tile.dark
            });
          }}
          onDelete={deletePreset}
          onAdd={startAdd}
        />
      ) : (
        <div className={styles['saveTarget']}>
          {saveTarget !== null && (
            <div className={styles['saveTargetHeader']}>
              <span className={styles['saveTargetTitle']}>
                {saveTarget.id !== undefined ? 'Edit theme' : 'New theme'}
              </span>
              <button
                type="button"
                onClick={closeEditor}
                className={styles['closeBtn']}
                aria-label="Close and return to presets"
              >
                <X className={styles['closeIcon']} />
              </button>
            </div>
          )}
          <ColorPickerPanel
            key={saveTarget?.id ?? (saveTarget ? 'new' : 'live')}
            mode={saveTarget !== null ? 'save' : 'live'}
            initial={saveTarget ?? currentPair}
            onLiveChange={(light, dark) => {
              setSaveError('');
              onApply(light, dark);
            }}
            onSave={handleSaveCustom}
            error={saveError}
          />
        </div>
      )}

      {tab === 'main' && pageCount > 1 && (
        <div className={styles['paginationWrapper']}>
          <Pagination
            page={page}
            pageCount={pageCount}
            onChange={goToPage}
            label="Board theme pages"
          />
        </div>
      )}

      <Switch
        className={styles['pager']}
        label="Hatched dark squares"
        description="Draw dark squares as diagonal lines in the dark colour, the classic style of printed problem books."
        checked={squarePattern === 'hatched'}
        onChange={(on) => setSquarePattern(on ? 'hatched' : 'solid')}
      />
    </div>
  );
});

BoardThemePicker.displayName = 'BoardThemePicker';
