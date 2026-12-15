import { memo, useId } from 'react';

import {
  POPEYE_CONDITIONS,
  POPEYE_OPTIONS
} from '@/shared/constants/popeyeLanguage';
import { Section } from '@/shared/ui/form/Section';
import {
  CONDITION_GRAMMAR,
  OPTION_GRAMMAR
} from '@/shared/utils/popeyeKeywords';

import { useProblemDraft } from './hooks/useProblemDraft';
import { KeywordGroup } from './KeywordGroup';
import { ProblemActionBar } from './ProblemActionBar';
import { ProblemGroup } from './ProblemGroup';
import { PublicationFields } from './PublicationFields';
import { Segmented } from './Segmented';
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

  return (
    <div className={styles.root} data-keep-selection="">
      <div className={styles.columns}>
        <Section
          title="Problem"
          description="The goal, fairy conditions and solving options."
          className={styles.card}
        >
          <ProblemGroup
            id={`${id}-stipulation`}
            label="Stipulation"
            hint={
              draft.structured
                ? 'A structured Popeye expression, for example 2->#1.'
                : 'Type a goal or pick one from the list.'
            }
            error={fieldError('stipulation')}
            aside={
              <Segmented
                label="Stipulation notation"
                value={draft.structured ? 'structured' : 'standard'}
                options={NOTATION_MODES}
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
            label="Conditions"
            hint="All 242 Popeye conditions. Select one to edit its parameters."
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
            label="Options"
            hint="Solving options such as SetPlay or Try."
            error={fieldError('options')}
            noun="option"
            keywords={POPEYE_OPTIONS}
            grammar={OPTION_GRAMMAR}
            value={draft.options}
            onChange={setOptions}
            inputRef={refs.options}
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
