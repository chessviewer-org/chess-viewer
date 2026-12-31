import { Suspense, useCallback, useId, useRef } from 'react';

import { Download, Upload } from '@/assets/icons';
import { useLocalStorage } from '@/lib/hooks/useLocalStorage';
import { useVisited } from '@/lib/hooks/useVisited';
import { t, tLabels } from '@/lib/language/translate';
import { lazyPanel } from '@/lib/platform/lazyPanel';
import { marksText, NO_MARKS, parseMarks } from '@/modules/board/boardMarks';
import type { BoardMarksHandle } from '@/modules/editor/components/ChessEditor';
import { DiagramWorkspace } from '@/modules/editor/DiagramWorkspace';
import { useHome } from '@/modules/editor/hooks/useHome';
import { FairySymbolPalette } from '@/modules/fairy/SymbolPalette/FairySymbolPalette';
import { PageActionMenu } from '@/ui/PageHeader/PageActionMenu';
import { PageAction, PageHeader } from '@/ui/PageHeader/PageHeader';
import { sectionPanelId, sectionTabId } from '@/ui/SectionTabs/sectionIds';
import { SectionTabs } from '@/ui/SectionTabs/SectionTabs';

import { CollectionBar } from './CollectionBar';
import { useCompositionFile } from './hooks/useCompositionFile';
import {
  type ImportedProblem,
  useProblemCollection
} from './hooks/useProblemCollection';
import styles from './styles/fairy-studio.module.scss';

const { Component: FairyProblem } = lazyPanel('fairy-problem', () =>
  import('@/modules/fairy/FairyProblem').then((module) => module.FairyProblem)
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
  const [olive, setOlive] = useLocalStorage<string | null>(
    'fairy-olive-entry',
    null
  );
  const marksRef = useRef<BoardMarksHandle>(null);
  const readMarks = useCallback(
    () => marksText(marksRef.current?.read() ?? NO_MARKS),
    []
  );
  const { handleEditorFenChange } = home;
  const showOnBoard = useCallback(
    ({ source, marks, olive: entry }: ImportedProblem) => {
      setOlive(entry);
      handleEditorFenChange(source);
      marksRef.current?.write(parseMarks(marks));
      setTab('diagram');
    },
    [handleEditorFenChange, setOlive, setTab]
  );
  const problems = useProblemCollection(showOnBoard, home.handleNotification);
  const { close: closeCollection } = problems;
  const openProblem = useCallback(
    (problem: ImportedProblem) => {
      closeCollection();
      showOnBoard(problem);
    },
    [closeCollection, showOnBoard]
  );
  const { importFile, saveFile } = useCompositionFile({
    fen: home.fen,
    olive,
    readMarks,
    onProblem: openProblem,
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
      marksRef={marksRef}
      fairyPalette={FairySymbolPalette}
      active={tab === 'diagram'}
      editorHidden={tab !== 'diagram'}
      header={
        <div className={styles.studio}>
          <PageHeader
            title={t('Fairy Chess Studio')}
            tabs={
              <SectionTabs
                id={tabsId}
                label={t('Studio sections')}
                tabs={tLabels(TABS)}
                value={tab}
                onChange={setTab}
              />
            }
            actions={
              <>
                <PageAction
                  icon={<Upload aria-hidden="true" />}
                  label={t('Import')}
                  aria-label={t('Import a Popeye, Olive or FEN file')}
                  onClick={() => fileRef.current?.click()}
                />
                <PageActionMenu
                  icon={<Download aria-hidden="true" />}
                  label={t('Save')}
                  hint={t('Save the problem as a file')}
                  items={[
                    {
                      id: 'inp',
                      extension: 'inp',
                      label: 'Popeye',
                      detail: t('Save the problem as a Popeye input file'),
                      onSelect: () => void saveFile('inp')
                    },
                    {
                      id: 'olv',
                      extension: 'olv',
                      label: 'Olive',
                      detail: t('Save the problem as an Olive file'),
                      onSelect: () => void saveFile('olv')
                    }
                  ]}
                />
                <input
                  ref={fileRef}
                  type="file"
                  accept=".inp,.olv,.txt,.fen"
                  hidden
                  aria-label={t('Popeye, Olive or FEN file')}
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
