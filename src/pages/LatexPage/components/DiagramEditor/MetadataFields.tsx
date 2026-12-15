import type { LatexCaptionStyle } from '@chessviewer-org/chess-viewer';

import {
  captionStyleOptions,
  effectiveCaptionStyle
} from '@/pages/LatexPage/utils/captionStyles';
import type {
  StudioPosition,
  StudioSettings
} from '@/pages/LatexPage/utils/latexProject';
import { CustomSelect } from '@/shared/ui/CustomSelect';
import { TextField } from '@/shared/ui/form/Fields';

import styles from './styles/diagram-editor.module.scss';

const DOCUMENT_DEFAULT = 'default';

interface Props {
  position: StudioPosition;
  settings: StudioSettings;
  style: LatexCaptionStyle;
  patch: (change: Partial<StudioPosition>) => void;
}

export function MetadataFields({ position, settings, style, patch }: Props) {
  const { latexPackage } = settings;
  const options = captionStyleOptions(latexPackage);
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
      <CustomSelect
        label="Caption style"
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
            label: `Document default (${labelOf(settings.captionStyle)})`
          },
          ...options.map(({ value, label }) => ({ value, label }))
        ]}
      />

      <div className={styles.fields}>
        {style === 'game' ? (
          <>
            {field('white', 'White', 'Kasparov, Garry')}
            {field('black', 'Black', 'Topalov, Veselin')}
            {field('event', 'Event', 'Wijk aan Zee')}
            {field('date', 'Date', '1999')}
          </>
        ) : (
          <>
            {field('stipulation', 'Stipulation', '#2, h#3, Win, Draw')}
            {style !== 'plain' && (
              <>
                {field('award', 'Award', '1st Prize')}
                {field(
                  'author',
                  'Author',
                  'Loyd, Sam',
                  latexPackage === 'diagram'
                    ? 'Surname, First name; ; between authors'
                    : undefined
                )}
                {field('source', 'Source', 'Chess Monthly, 1903')}
              </>
            )}
          </>
        )}
      </div>
    </>
  );
}
