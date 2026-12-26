import { lazy, Suspense, useCallback, useId, useRef } from 'react';

import { Download, Upload } from '@/assets/icons';
import { useLocalStorage } from '@/lib/hooks/useLocalStorage';
import { useVisited } from '@/lib/hooks/useVisited';
import { t, tLabels } from '@/lib/language/translate';
import { DiagramWorkspace } from '@/modules/editor/DiagramWorkspace';
import { useHome } from '@/modules/editor/hooks/useHome';
import { FairySymbolPalette } from '@/modules/fairy/SymbolPalette/FairySymbolPalette';
import { PageAction, PageHeader } from '@/ui/PageHeader/PageHeader';
import { sectionPanelId, sectionTabId } from '@/ui/SectionTabs/sectionIds';
import { SectionTabs } from '@/ui/SectionTabs/SectionTabs';

import { CollectionBar } from './CollectionBar';
import { useCompositionFile } from './hooks/useCompositionFile';
import { useProblemCollection } from './hooks/useProblemCollection';
import styles from './styles/fairy-studio.module.scss';

const FairyProblem = lazy(() =>
  import('@/modules/fairy/FairyProblem').then(
    ({ FairyProblem: component }) => ({ default: component })
  )
);

type StudioTab = 'diagram' | 'problem';
const TABS = [
  { id: 'diagram', label: 'Diagram' },
  { id: 'problem', label: 'Problem' }
] as const;

export default function FairyChessPage() {
  const home = useHome('fairy');
  const tabsId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [savedTab, setTab] = useLocalStorage<StudioTab>(
    'fairy-studio-tab',
    'diagram'
  );
  const tab = TABS.some(({ id }) => id === savedTab) ? savedTab : 'diagram';
  const visited = useVisited(tab);
  const { handleEditorFenChange } = home;
  const showOnBoard = useCallback(
    (position: string) => {
      handleEditorFenChange(position);
      setTab('diagram');
    },
    [handleEditorFenChange, setTab]
  );
  const problems = useProblemCollection(showOnBoard, home.handleNotification);
  const { close: closeCollection } = problems;
  const openPosition = useCallback(
    (position: string) => {
      closeCollection();
      showOnBoard(position);
    },
    [closeCollection, showOnBoard]
  );
  const { importFile, saveFile } = useCompositionFile({
    fen: home.fen,
    onPosition: openPosition,
    onCollection: problems.open,
    notify: home.handleNotification
  });
  const panel = (id: StudioTab) => ({
    role: 'tabpanel' as const,
    id: sectionPanelId(tabsId, id),
    'aria-labelledby': sectionTabId(tabsId, id),
    hidden: tab !== id
  });

  return (
    <DiagramWorkspace
      home={home}
      variant="fairy"
      fairyPalette={FairySymbolPalette}
      active={tab === 'diagram'}
      editorHidden={tab !== 'diagram'}
      header={
        <div className={styles.studio}>
          <PageHeader
            title={t('Fairy Chess Studio')}
            actions={
              <>
                <PageAction
                  icon={<Upload aria-hidden="true" />}
                  label={t('Import')}
                  aria-label={t('Import a Popeye or FEN file')}
                  onClick={() => fileRef.current?.click()}
                />
                <PageAction
                  icon={<Download aria-hidden="true" />}
                  label={t('Save .inp')}
                  aria-label={t('Save the problem as a Popeye input file')}
                  onClick={saveFile}
                />
                <input
                  ref={fileRef}
                  type="file"
                  accept=".inp,.txt,.fen"
                  hidden
                  aria-label={t('Popeye or FEN file')}
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    if (file) void importFile(file);
                    event.currentTarget.value = '';
                  }}
                />
              </>
            }
          />
          {problems.collection && (
            <CollectionBar
              collection={problems.collection}
              onSelect={problems.select}
              onClose={problems.close}
            />
          )}
          <SectionTabs
            id={tabsId}
            label={t('Studio sections')}
            tabs={tLabels(TABS)}
            value={tab}
            onChange={setTab}
          />
        </div>
      }
    >
      <div {...panel('problem')}>
        {visited('problem') && (
          <Suspense fallback={<p role="status">{t('Loading problem…')}</p>}>
            <FairyProblem
              fen={home.fen}
              onChange={home.handleEditorFenChange}
            />
          </Suspense>
        )}
      </div>
    </DiagramWorkspace>
  );
}
