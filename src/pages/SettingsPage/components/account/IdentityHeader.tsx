import { sanitizeInput } from '@chessviewer-org/chess-viewer';
import { useEffect, useRef, useState } from 'react';

import { Check, Pencil, User as UserIcon, X } from '@/assets/icons';
import styles from '@/pages/SettingsPage/styles/identity-header.module.scss';
import { useValueChange } from '@/shared/hooks/useValueChange';

const MAX_DISPLAY_NAME = 60;

export function IdentityHeader({
  displayName,
  email,
  loading,
  onSaveName,
  isAuthenticated
}: {
  displayName: string;
  email: string | null;
  loading: boolean;
  onSaveName: (name: string) => Promise<void>;
  isAuthenticated: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(displayName);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useValueChange(editing ? displayName : null, () => {
    if (!editing) return;
    setDraft(displayName);
    setSaveError(null);
  });

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing, displayName]);

  const trimmed = sanitizeInput(draft).slice(0, MAX_DISPLAY_NAME).trim();
  const canSave = trimmed.length > 0 && trimmed !== displayName;
  const commit = async () => {
    if (!canSave) {
      setEditing(false);
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      await onSaveName(trimmed);
      setEditing(false);
    } catch (err: unknown) {
      setSaveError(
        err instanceof Error ? err.message : 'Failed to save. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };
  const cancel = () => {
    setEditing(false);
    setSaveError(null);
  };

  return (
    <section className={`${styles.root} card-elevated`}>
      <div className={styles.avatar}>
        {displayName ? (
          displayName.charAt(0)
        ) : (
          <UserIcon className={styles.avatarIcon} aria-hidden="true" />
        )}
      </div>
      <div className={styles.details}>
        {editing ? (
          <div className={styles.editor}>
            <div className={styles.editorRow}>
              <label htmlFor="account-display-name" className="sr-only">
                Display name
              </label>
              <input
                ref={inputRef}
                id="account-display-name"
                type="text"
                value={draft}
                maxLength={MAX_DISPLAY_NAME}
                disabled={loading || saving}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void commit();
                  if (e.key === 'Escape') cancel();
                }}
                placeholder="Your name"
                className={styles.nameInput}
              />
              <div className={styles.editorActions}>
                <button
                  type="button"
                  onClick={() => void commit()}
                  disabled={!canSave || saving}
                  aria-label="Save display name"
                  className={`${styles.saveButton} focus-ring`}
                >
                  <Check className={styles.buttonIcon} aria-hidden="true" />
                  {saving ? 'Saving…' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={cancel}
                  disabled={saving}
                  aria-label="Cancel editing display name"
                  className={styles.cancelButton}
                >
                  <X className={styles.buttonIcon} aria-hidden="true" />
                </button>
              </div>
            </div>
            {saveError && <p className={styles.saveError}>{saveError}</p>}
          </div>
        ) : (
          <>
            <p className={styles.name}>
              {displayName ||
                (isAuthenticated ? 'ChessViewer user' : 'Local user')}
            </p>
            {isAuthenticated && email ? (
              <p className={styles.email}>{email}</p>
            ) : (
              <span className={styles.badge}>Not synchronized</span>
            )}
          </>
        )}
      </div>
      {!editing && (
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label="Edit display name"
          className={styles.editButton}
        >
          <Pencil className={styles.buttonIcon} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
