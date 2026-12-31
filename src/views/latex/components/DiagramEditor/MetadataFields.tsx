import type { LatexCaptionStyle } from 'problemist/latex';
import type { ReactNode } from 'react';

import { t } from '@/lib/language/translate';
import type {
  StudioPosition,
  StudioSettings
} from '@/modules/latex/project/projectModel';
import { CustomSelect } from '@/ui/CustomSelect';
import { TextField } from '@/ui/form/Fields';
import {
  captionStyleLabels,
  effectiveCaptionStyle
} from '@/views/latex/utils/captionStyles';

import styles from './styles/diagram-editor.module.scss';

const DOCUMENT_DEFAULT = 'default';

interface Props {
  position: StudioPosition;
  settings: StudioSettings;
  style: LatexCaptionStyle;
  patch: (change: Partial<StudioPosition>) => void;
  children?: ReactNode;
}

export function MetadataFields({
  position,
  settings,
  style,
  patch,
  children
}: Props) {
  const { latexPackage } = settings;
  const options = captionStyleLabels(latexPackage);
  const labelOf = (value: LatexCaptionStyle) =>
    options.find((o) => o.value === effectiveCaptionStyle(latexPackage, value))
      ?.label ?? value;
  const field = (
    key: keyof StudioPosition,
    label: string,
    placeholder: string,
    hint?: string
  ) => (
    <TextField
      label={label}
      value={String(position[key])}
      onChange={(value) => patch({ [key]: value })}
      placeholder={placeholder}
      hint={hint}
    />
  );

  return (
    <>
      <div className={styles.captionHead}>
        <CustomSelect
          compact
          label={t('Caption style')}
          value={
            position.captionStyle
              ? effectiveCaptionStyle(latexPackage, position.captionStyle)
              : DOCUMENT_DEFAULT
          }
          onChange={(value) =>
            patch({ captionStyle: value === DOCUMENT_DEFAULT ? null : value })
          }
          options={[
            {
              value: DOCUMENT_DEFAULT,
              label: t('Document default ({name})', {
                name: labelOf(settings.captionStyle)
              })
            },
            ...options.map(({ value, label }) => ({ value, label }))
          ]}
        />
        {children}
      </div>

      <div className={styles.fields}>
        {style === 'game' ? (
          <>
            {field('white', t('White'), 'Kasparov, Garry')}
            {field('black', t('Black'), 'Topalov, Veselin')}
            {field('event', t('Event'), 'Wijk aan Zee')}
            {field('date', t('Date'), '1999')}
          </>
        ) : (
          <>
            {field('stipulation', t('Stipulation'), '#2, h#3, Win, Draw')}
            {style !== 'plain' && (
              <>
                {field('award', t('Award'), '1st Prize')}
                {field(
                  'author',
                  t('Author'),
                  'Loyd, Sam',
                  latexPackage === 'diagram'
                    ? t('Surname, First name; ; between authors')
                    : undefined
                )}
                {field('source', t('Source'), 'Chess Monthly, 1903')}
              </>
            )}
          </>
        )}
      </div>
    </>
  );
}
