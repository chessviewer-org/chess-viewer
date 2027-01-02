import { useState } from 'react';

import type { Notify } from '@/lib/engines/core/types';
import { t } from '@/lib/language/translate';
import { CopyField } from '@/modules/editor/components/CopyField';
import { useCopyFeedback } from '@/modules/editor/hooks/useCopyFeedback';
import styles from '@/modules/editor/styles/share-dialog.module.scss';
import {
  EMBED_SIZES,
  type EmbedBoard,
  embedCode,
  type EmbedSize
} from '@/modules/embed/embedAddress';
import { Segmented } from '@/ui/form/Segmented';

const SIZE_OPTIONS = EMBED_SIZES.map((size) => ({
  value: size,
  label: `${size} px`
}));

interface EmbedSectionProps {
  board: EmbedBoard;
  onNotify: Notify | undefined;
}

export function EmbedSection({ board, onNotify }: EmbedSectionProps) {
  const [size, setSize] = useState<EmbedSize>(480);
  const code = embedCode(board, size, window.location.origin);
  const { copied, copy } = useCopyFeedback(
    code,
    t('Could not copy the code'),
    onNotify
  );

  return (
    <div className={styles.embed}>
      <CopyField
        label={t('Embed on a website')}
        hint={t('Paste the code into a page to show this board there.')}
        value={code}
        action={t('Copy code')}
        copied={copied}
        onCopy={() => void copy()}
      >
        <Segmented
          label={t('Board size')}
          hideLabel
          value={size}
          options={SIZE_OPTIONS}
          onChange={setSize}
        />
      </CopyField>
    </div>
  );
}
