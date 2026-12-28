import { CONDITION_GRAMMAR, OPTION_GRAMMAR } from 'problemist/popeye';
import { POPEYE_CONDITIONS, POPEYE_OPTIONS } from 'problemist/popeye';
import { memo, useId } from 'react';

import { t, tLabels } from '@/lib/language/translate';
import { joinInvisible, splitInvisible } from '@/lib/popeye/invisible';
import { TextField } from '@/ui/form/Fields';
import { Section } from '@/ui/form/Section';

import { useProblemDraft } from './hooks/useProblemDraft';
import { KeywordGroup } from './KeywordGroup';
import { ProblemActionBar } from './ProblemActionBar';
import { ProblemGroup } from './ProblemGroup';
import { PublicationFields } from './PublicationFields';
import { RadioSegments } from './RadioSegments';
import { StipulationField } from './StipulationField';
import styles from './styles/fairy-problem.module.scss';

interface FairyProblemProps {
  fen: string;
  onChange: (position: string) => void;
}

const NOTATION_MODES = [
  { value: 'standard', label: 'Standard' },
  { value: 'structured', label: 'Structured' }
] as const;

export const FairyProblem = memo(function FairyProblem({
  fen,
  onChange
}: FairyProblemProps) {
  const id = useId();
  const {
    refs,
    draft,
    error,
    isDirty,
    update,
    updateMetadata,
    setConditions,
    setOptions,
    saveProblem,
    discard,
    fieldError,
    state,
    status
  } = useProblemDraft(fen, onChange);

  const invisible = splitInvisible(draft.metadata.remark);

  return (
    <div className={styles.root} data-keep-selection="">
      <div className={styles.columns}>
        <Section
          title={t('Problem')}
          description={t('The goal, fairy conditions and solving options.')}
          className={styles.card}
        >
          <ProblemGroup
            id={`${id}-stipulation`}
            label={t('Stipulation')}
            hint={
              draft.structured
                ? t('A structured Popeye expression, for example 2->#1.')
                : t('Type a goal or pick one from the list.')
            }
            error={fieldError('stipulation')}
            aside={
              <RadioSegments
                label={t('Stipulation notation')}
                value={draft.structured ? 'structured' : 'standard'}
                options={tLabels(NOTATION_MODES)}
                onChange={(value) =>
                  update({ structured: value === 'structured' })
                }
              />
            }
          >
            {(describedBy) => (
              <StipulationField
                id={`${id}-stipulation`}
                value={draft.stipulation}
                structured={draft.structured}
                onChange={(stipulation) => update({ stipulation })}
                invalid={error?.field === 'stipulation'}
                describedBy={describedBy}
                inputRef={refs.stipulation}
              />
            )}
          </ProblemGroup>
          <KeywordGroup
            id={`${id}-conditions`}
            label={t('Conditions')}
            hint={t(
              'All 242 Popeye conditions. Select one to edit its parameters.'
            )}
            error={fieldError('conditions')}
            noun="condition"
            keywords={POPEYE_CONDITIONS}
            grammar={CONDITION_GRAMMAR}
            value={draft.conditions}
            onChange={setConditions}
            inputRef={refs.conditions}
          />
          <KeywordGroup
            id={`${id}-options`}
            label={t('Options')}
            hint={t('Solving options such as SetPlay or Try.')}
            error={fieldError('options')}
            noun="option"
            keywords={POPEYE_OPTIONS}
            grammar={OPTION_GRAMMAR}
            value={draft.options}
            onChange={setOptions}
            inputRef={refs.options}
          />
          <TextField
            label={t('Total invisible pieces')}
            hint={t('Pieces that Popeye counts but that have no known square.')}
            value={invisible.count}
            maxLength={2}
            placeholder="0"
            onChange={(value) =>
              updateMetadata(
                'remark',
                joinInvisible(
                  value.replaceAll(/\D/g, '').replace(/^0+/, ''),
                  invisible.text
                )
              )
            }
          />
        </Section>

        <PublicationFields
          metadata={draft.metadata}
          twinError={fieldError('twin')}
          onChange={updateMetadata}
        />
      </div>

      <ProblemActionBar
        status={status}
        state={state}
        dirty={isDirty}
        onDiscard={discard}
        onApply={saveProblem}
      />
    </div>
  );
});
