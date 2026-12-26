import { memo, useId } from 'react';

import { Archive, Check, Download, Lightbulb } from '@/assets/icons';
import { tRich } from '@/lib/language/richPhrase';
import { t } from '@/lib/language/translate';
import {
  BoardSizeGroup,
  FormatGroup,
  QualityGroup
} from '@/modules/export/ExportOptionGroups';
import controls from '@/modules/export/styles/export-controls.module.scss';
import type { useAdvancedFEN } from '@/views/advancedFen/hooks/useAdvancedFEN';
import styles from '@/views/advancedFen/styles/wizard-export-settings.module.scss';

type AdvancedFENReturn = ReturnType<typeof useAdvancedFEN>;

interface WizardExportSettingsProps {
  state: AdvancedFENReturn['state'];
  handlers: AdvancedFENReturn['handlers'];
}

export const WizardExportSettings = memo(function WizardExportSettings({
  state,
  handlers
}: WizardExportSettingsProps) {
  const noFormats = state.selectedFormats.length === 0;
  const fileNameId = useId();

  return (
    <div className={styles.panel}>
      <FormatGroup
        selected={state.selectedFormats}
        onToggle={handlers.toggleFormat}
      />
      <QualityGroup
        value={state.exportQuality}
        onChange={handlers.setExportQuality}
        classes={styles}
      />
      <BoardSizeGroup
        preset={state.boardSizePreset}
        customInput={state.customBoardSizeInput}
        error={state.customBoardSizeError}
        onSelectPreset={handlers.selectBoardSizePreset}
        onCustomChange={handlers.updateCustomBoardSize}
        classes={styles}
      />

      <div className={controls.group}>
        <h3 id={fileNameId} className={controls.eyebrow}>
          {t('File Name')}
        </h3>
        <div className={styles.fileName}>
          <input
            aria-labelledby={fileNameId}
            value={state.fileNamesInput}
            onChange={(e) => handlers.updateFileNames(e.target.value)}
            placeholder="e.g. Position1, Tactic2"
            className={controls.textInput}
          />
          <div className={styles.fileHint}>
            <span>
              {t('Preview for Board {number}:', {
                number: state.safeCurrentIndex + 1
              })}
            </span>
            <span className={styles.fileHintValue}>{state.activeFileName}</span>
          </div>
        </div>
        <div className={styles.tip}>
          <div className={styles.tipAccent}></div>
          <div className={styles.tipBody}>
            <div className={styles.tipIconWrap}>
              <div className={styles.tipIconBadge}>
                <Lightbulb className={styles.tipIcon} />
              </div>
            </div>
            <div className={styles.tipContent}>
              <h4 className={styles.tipTitle}>
                {t('Pro Tip')}{' '}
                <span className={styles.tipBadge}>{t('Smart Naming')}</span>
              </h4>
              <ul className={styles.tipList}>
                <li className={styles.tipItem}>
                  <span className={styles.tipBullet}>•</span>
                  <span>
                    {tRich(
                      'Enter a single name, e.g. {name}, to number the positions automatically: {result}, etc.',
                      {
                        name: <code className={styles.tipCode}>Tactic</code>,
                        result: <code className={styles.tipCode}>Tactic-1</code>
                      }
                    )}
                  </span>
                </li>
                <li className={styles.tipItem}>
                  <span className={styles.tipBullet}>•</span>
                  <span>
                    {tRich(
                      'Use brackets to give ranges their own names: {example}',
                      {
                        example: (
                          <code className={styles.tipCode}>
                            Sicilian[1-4], Trap[5-6]
                          </code>
                        )
                      }
                    )}
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.chain}>
        <label className={styles.chainLabel}>
          <div className={styles.chainControl}>
            <input
              type="checkbox"
              checked={state.isChained}
              onChange={(e) => handlers.setIsChained(e.target.checked)}
              className={styles.chainInput}
            />
            <div className={styles.chainBox} />
            <Check className={styles.chainCheck} strokeWidth={3} />
          </div>
          <span className={styles.chainText}>
            {t('Apply to all positions')}
          </span>
        </label>
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          onClick={handlers.handleExportActive}
          disabled={noFormats}
          className={styles.downloadActive}
        >
          <Download className={styles.downloadIcon} />
          <span>
            {t('Download active ({number})', {
              number: state.safeCurrentIndex + 1
            })}
          </span>
        </button>
        <button
          type="button"
          onClick={handlers.handleExportBatch}
          disabled={noFormats}
          className={styles.downloadZip}
        >
          <Archive className={styles.downloadIcon} />
          <span>
            {t('Download ZIP ({count})', { count: state.validFens.length })}
          </span>
        </button>
      </div>
    </div>
  );
});

WizardExportSettings.displayName = 'WizardExportSettings';
