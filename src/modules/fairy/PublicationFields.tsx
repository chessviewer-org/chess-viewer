import { POPEYE_TWIN_TEMPLATES, POPEYE_ZERO_TEMPLATE } from 'problemist/popeye';
import { type MetadataKey } from 'problemist/popeye';

import { t } from '@/lib/language/translate';
import { joinInvisible, splitInvisible } from '@/lib/popeye/invisible';
import { TextField } from '@/ui/form/Fields';
import { Section } from '@/ui/form/Section';

import { METADATA_LABELS } from './problemModel';
import styles from './styles/fairy-problem.module.scss';

interface Props {
  metadata: Record<MetadataKey, string>;
  twinError: string | null;
  onChange: (key: MetadataKey, value: string) => void;
}

const SINGLE_LINE = ['author', 'title', 'origin'] as const;

export function PublicationFields({ metadata, twinError, onChange }: Props) {
  const { count, text } = splitInvisible(metadata.remark);
  return (
    <Section
      title={t('Publication')}
      description={t('Credits and notes shown in exports and the legend.')}
      className={styles.card}
    >
      <div className={styles.publicationNames}>
        {SINGLE_LINE.map((key) => (
          <TextField
            key={key}
            label={t(METADATA_LABELS[key])}
            value={metadata[key]}
            maxLength={200}
            onChange={(value) => onChange(key, value)}
          />
        ))}
      </div>
      <TextField
        label={t(METADATA_LABELS.remark)}
        value={text}
        multiline
        rows={2}
        maxLength={4000}
        onChange={(value) => onChange('remark', joinInvisible(count, value))}
      />
      <TextField
        label={t(METADATA_LABELS.twin)}
        value={metadata.twin}
        multiline
        rows={2}
        mono
        maxLength={4000}
        hint={t('One twin per line.')}
        error={twinError}
        placeholder="Move e4 e3"
        inputClassName={styles.twinInput}
        onChange={(value) => onChange('twin', value)}
      />
      <div
        role="group"
        aria-label={t('Insert a Popeye twinning')}
        className={styles.twinTemplates}
      >
        <button
          type="button"
          title={POPEYE_ZERO_TEMPLATE}
          className={styles.twinTemplate}
          onClick={() =>
            onChange(
              'twin',
              metadata.twin.trim()
                ? `${POPEYE_ZERO_TEMPLATE}\n${metadata.twin.trim()}`
                : POPEYE_ZERO_TEMPLATE
            )
          }
        >
          zero position
        </button>
        {Object.entries(POPEYE_TWIN_TEMPLATES).map(([name, template]) => (
          <button
            key={name}
            type="button"
            title={template}
            className={styles.twinTemplate}
            onClick={() =>
              onChange(
                'twin',
                metadata.twin.trim()
                  ? `${metadata.twin.trimEnd()}\n${template}`
                  : template
              )
            }
          >
            {name}
          </button>
        ))}
      </div>
    </Section>
  );
}
