import { useCallback, useId, useRef } from 'react';

import { Download, Upload } from '@/assets/icons';
import { DiagramWorkspace } from '@/components/interactions/Editor/DiagramWorkspace';
import { FairyProblem } from '@/components/interactions/FairySetup/FairyProblem';
import { FairySymbolPalette } from '@/components/interactions/PiecePalette/FairySymbolPalette';
import { useHome } from '@/pages/HomePage/hooks/useHome';
import { useLocalStorage } from '@/shared/hooks/useLocalStorage';
import { useVisited } from '@/shared/hooks/useVisited';
import { PageAction, PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import {
  sectionPanelId,
  sectionTabId
} from '@/shared/ui/SectionTabs/sectionIds';
import { SectionTabs } from '@/shared/ui/SectionTabs/SectionTabs';

import { CollectionBar } from './CollectionBar';
import { useCompositionFile } from './hooks/useCompositionFile';
import { useProblemCollection } from './hooks/useProblemCollection';
import styles from './styles/fairy-studio.module.scss';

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
            title="Fairy Chess Studio"
            description="Compose fairy chess problems with any Popeye piece, condition and stipulation, then solve them with Popeye 4.103 right in your browser."
            actions={
              <>
                <PageAction
                  icon={<Upload aria-hidden="true" />}
                  label="Import"
                  aria-label="Import a Popeye or FEN file"
                  onClick={() => fileRef.current?.click()}
                />
                <PageAction
                  icon={<Download aria-hidden="true" />}
                  label="Save .inp"
                  aria-label="Save the problem as a Popeye input file"
                  onClick={saveFile}
                />
                <input
                  ref={fileRef}
                  type="file"
                  accept=".inp,.txt,.fen"
                  hidden
                  aria-label="Popeye or FEN file"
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
            label="Studio sections"
            tabs={TABS}
            value={tab}
            onChange={setTab}
          />
        </div>
      }
    >
      <div {...panel('problem')}>
        {visited('problem') && (
          <FairyProblem fen={home.fen} onChange={home.handleEditorFenChange} />
        )}
      </div>
    </DiagramWorkspace>
  );
}
