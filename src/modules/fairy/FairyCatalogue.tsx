import type { FairyColor } from 'problemist/fairy';
import {
  FAIRY_ATTRIBUTES,
  FAIRY_FAMILIES,
  FAIRY_WALKS
} from 'problemist/fairy';
import { fairyDiscSVG, namedCell } from 'problemist/fairy';
import { memo, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { SlidersHorizontal } from '@/assets/icons';
import { useLocalStorage } from '@/lib/hooks/useLocalStorage';
import { useStoredPagination } from '@/lib/hooks/usePagination';
import { oneOf, textValue, useViewState } from '@/lib/hooks/useViewState';
import { t, tKnown } from '@/lib/language/translate';
import type { BoardCell } from '@/lib/types';
import { CustomSelect } from '@/ui/CustomSelect';
import { ModalShell } from '@/ui/Modal/ModalShell';
import { Pagination } from '@/ui/Pagination/Pagination';

import { AttributeFilter } from './AttributeFilter';
import { useGridColumns } from './hooks/useGridColumns';
import { NamedPieceTile } from './NamedPieceTile';
import { SearchField } from './SearchField';
import styles from './styles/fairy-catalogue.module.scss';

interface FairyCatalogueProps {
  color: FairyColor;
  selectedPiece: BoardCell | null;
  onSelect: (piece: BoardCell) => void;
  onKeyboardPick: (piece: BoardCell) => void;
}

const SINGLE_ROW_COLUMNS = 12;
const searchableWalks = () => {
  const { compare } = new Intl.Collator('en', { numeric: true });
  return [...FAIRY_WALKS]
    .sort((a, b) => compare(a.code, b.code))
    .map((walk) => ({
      walk,
      search: `${walk.code} ${walk.name}`.toLowerCase()
    }));
};
const COLOR_NAMES = { w: 'White', b: 'Black', n: 'Neutral' } as const;
const familyOf = oneOf(['', ...FAIRY_FAMILIES.map(({ id }) => id)], '');
const familyOptions = () => [
  { value: '', label: t('All families') },
  ...FAIRY_FAMILIES.map(({ id, label, codes }) => ({
    value: id,
    label: `${tKnown(label)} (${codes.length})`
  }))
];

function discImage(color: FairyColor, code: string): HTMLImageElement {
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(fairyDiscSVG(color, code))}`;
  return image;
}

export const FairyCatalogue = memo(function FairyCatalogue({
  color,
  selectedPiece,
  onSelect,
  onKeyboardPick
}: FairyCatalogueProps) {
  const [storedAttributes, setAttributes] = useLocalStorage<string[]>(
    'fairy-named-attributes',
    []
  );
  const attributes: string[] = useMemo(
    () =>
      Array.isArray(storedAttributes)
        ? FAIRY_ATTRIBUTES.filter((value) => storedAttributes.includes(value))
        : [],
    [storedAttributes]
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useViewState('cv_fairy_query', '', textValue);
  const [familyId, setFamilyId] = useViewState('cv_fairy_family', '', familyOf);
  const gridRef = useRef<HTMLDivElement>(null);
  const columns = useGridColumns(gridRef);
  const pageSize = columns >= SINGLE_ROW_COLUMNS ? columns : columns * 2;
  const walks = useMemo(() => searchableWalks(), []);
  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    const family = FAIRY_FAMILIES.find(({ id }) => id === familyId);
    return walks.filter(
      ({ walk, search }) =>
        search.includes(term) && (!family || family.codes.includes(walk.code))
    );
  }, [walks, query, familyId]);
  const { page, pageCount, goTo, next, prev, swipeHandlers } =
    useStoredPagination('cv_fairy_catalogue_page', matches.length, pageSize);
  const start = Math.min(page, pageCount - 1) * pageSize;
  const visibleWalks = useMemo(
    () => matches.slice(start, start + pageSize),
    [matches, start, pageSize]
  );

  const entries = useMemo(
    () =>
      visibleWalks.map(({ walk }) => ({
        walk,
        piece: namedCell(color, walk.code, attributes)
      })),
    [visibleWalks, color, attributes]
  );
  const discs = useMemo(
    () =>
      Object.fromEntries(
        visibleWalks.map(({ walk }) => [walk.code, discImage(color, walk.code)])
      ),
    [visibleWalks, color]
  );
  const prefix = attributes.length > 0 ? `${attributes.join(' ')} ` : '';

  const toggleAttribute = (attribute: string) =>
    setAttributes(
      attributes.includes(attribute)
        ? attributes.filter((value) => value !== attribute)
        : [...attributes, attribute]
    );
  const searchPieces = (value: string) => {
    setQuery(value);
    goTo(0);
  };

  return (
    <section aria-label={t('Named pieces')} className={styles.catalogue}>
      <div className={styles.attributes}>
        <button
          type="button"
          aria-expanded={menuOpen}
          aria-haspopup="dialog"
          onClick={() => setMenuOpen((open) => !open)}
          className={styles.attributesButton}
          data-selected={attributes.length > 0 || undefined}
        >
          <SlidersHorizontal className={styles.filterIcon} aria-hidden="true" />
          <span className={styles.attributesLabel}>{t('Attributes')}</span>
          {attributes.length > 0 && (
            <span className={styles.count}>{attributes.length}</span>
          )}
        </button>
      </div>
      <div className={styles.family}>
        <CustomSelect
          ariaLabel={t('Piece family')}
          value={familyId}
          options={familyOptions()}
          compact
          onChange={(value) => {
            setFamilyId(value);
            goTo(0);
          }}
        />
      </div>
      <SearchField
        label={t('Search named pieces')}
        placeholder={t('Search name or code…')}
        value={query}
        onChange={searchPieces}
      />
      <div className={styles.body}>
        <div
          ref={gridRef}
          role="toolbar"
          aria-label={t('Named fairy pieces')}
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
            event.preventDefault();
            event.currentTarget.focus();
            if (event.key === 'ArrowRight') next();
            else prev();
          }}
          {...swipeHandlers}
          className={styles.grid}
        >
          {entries.map(({ walk, piece }) => (
            <NamedPieceTile
              key={walk.code}
              piece={piece}
              title={`${prefix}${walk.name} (${walk.code})`}
              label={t('Place {piece}', {
                piece: `${prefix}${walk.name} (${walk.code}), ${t(COLOR_NAMES[color])}`
              })}
              selected={selectedPiece === piece}
              hasAttributes={attributes.length > 0}
              image={discs[walk.code] ?? null}
              onSelect={onSelect}
              onKeyboardPick={onKeyboardPick}
            />
          ))}
        </div>
        {matches.length === 0 && (
          <div className={styles.noResults}>
            <p>{t('No pieces match “{query}”.', { query })}</p>
            <p className={styles.searchHint}>
              {t('Try another name or code, or clear the search.')}
            </p>
          </div>
        )}
        <Pagination
          page={page}
          pageCount={pageCount}
          onChange={goTo}
          label={t('Named pieces pages')}
          className={styles.pagination}
        />
      </div>
      {menuOpen &&
        createPortal(
          <ModalShell
            isOpen
            title={t('Named piece attributes')}
            onClose={() => setMenuOpen(false)}
          >
            <AttributeFilter
              attributes={attributes}
              onToggle={toggleAttribute}
              onClear={() => setAttributes([])}
            />
          </ModalShell>,
          document.body
        )}
    </section>
  );
});
