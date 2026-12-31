import { type KeyboardEvent, useLayoutEffect, useRef, useState } from 'react';

import { Check, ChevronRight } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import { focusFirst, moveFocus } from '@/lib/platform/menuNavigation';
import styles from '@/modules/analysis/styles/analysis.module.scss';
import {
  MOVE_ANNOTATIONS,
  type MoveAnnotation
} from '@/modules/analysis/tree/model';

import { ANNOTATION_LABELS, ANNOTATION_TONES } from './annotationLabels';
import { MENU_EDGE, MENU_GAP } from './hooks/useMoveMenuPosition';

interface Props {
  current: MoveAnnotation | undefined;
  disabled: boolean;
  onSelect: (annotation: MoveAnnotation | undefined) => void;
}

export function AnnotateSubmenu({ current, disabled, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const submenuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const submenu = submenuRef.current;
    const trigger = triggerRef.current;
    if (!open || !submenu || !trigger) return;
    const menu = trigger.closest('[role="menu"]');
    if (!menu) return;
    const bounds = menu.getBoundingClientRect();
    const row = trigger.getBoundingClientRect();
    const { width, height } = submenu.getBoundingClientRect();
    const viewport = document.documentElement;
    const right = bounds.right + MENU_GAP;
    const left = bounds.left - MENU_GAP - width;

    if (right + width > viewport.clientWidth - MENU_EDGE && left < MENU_EDGE) {
      submenu.setAttribute('data-inline', '');
      focusFirst(submenu);
      return;
    }

    submenu.style.left = `${right + width <= viewport.clientWidth - MENU_EDGE ? right : left}px`;
    submenu.style.top = `${Math.max(MENU_EDGE, Math.min(row.top, viewport.clientHeight - MENU_EDGE - height))}px`;
    focusFirst(submenu);

    const dismiss = (event: Event) => {
      if (event.target instanceof Node && submenu.contains(event.target))
        return;
      trigger.focus({ preventScroll: true });
      setOpen(false);
    };
    window.addEventListener('scroll', dismiss, true);
    return () => window.removeEventListener('scroll', dismiss, true);
  }, [open]);

  const closeToTrigger = () => {
    setOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  };

  const onTriggerKey = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowRight') return;
    event.preventDefault();
    event.stopPropagation();
    if (submenuRef.current) focusFirst(submenuRef.current);
    else setOpen(true);
  };

  const onSubmenuKey = (event: KeyboardEvent) => {
    if (event.key === 'Tab') return;
    event.stopPropagation();
    if (event.key === 'ArrowLeft' || event.key === 'Escape') {
      event.preventDefault();
      closeToTrigger();
    } else if (submenuRef.current && moveFocus(submenuRef.current, event.key)) {
      event.preventDefault();
    }
  };

  return (
    <div
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        role="menuitem"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        tabIndex={-1}
        onClick={() => setOpen(!open)}
        onKeyDown={onTriggerKey}
      >
        <span>{t('Annotation')}</span>
        {current && (
          <span
            className={styles.moveMenuValue}
            data-tone={ANNOTATION_TONES[current]}
          >
            {current}
          </span>
        )}
        <ChevronRight className={styles.moveMenuChevron} aria-hidden="true" />
      </button>
      {open && (
        <div
          ref={submenuRef}
          role="menu"
          tabIndex={-1}
          aria-label={t('Annotation')}
          className={styles.moveSubmenu}
          onKeyDown={onSubmenuKey}
        >
          {MOVE_ANNOTATIONS.map((annotation) => (
            <button
              key={annotation}
              type="button"
              role="menuitemradio"
              aria-checked={current === annotation}
              tabIndex={-1}
              onClick={() => onSelect(annotation)}
            >
              <span
                className={styles.moveAnnotationSymbol}
                data-tone={ANNOTATION_TONES[annotation]}
              >
                {annotation}
              </span>
              <span>{t(ANNOTATION_LABELS[annotation])}</span>
              {current === annotation && (
                <Check className={styles.moveMenuCheck} aria-hidden="true" />
              )}
            </button>
          ))}
          <hr />
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            disabled={!current}
            onClick={() => onSelect(undefined)}
          >
            {t('Clear annotation')}
          </button>
        </div>
      )}
    </div>
  );
}
