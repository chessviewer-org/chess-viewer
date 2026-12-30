import { Component, type ErrorInfo, type ReactNode } from 'react';

import { Bug, Home, Mail, RefreshCw } from '@/assets/icons';
import { CONTACT_EMAIL, REPO_ISSUES_URL } from '@/config/projectLinks';
import { t } from '@/lib/language/translate';
import { logger } from '@/lib/platform/logger';
import { Seo } from '@/ui/Seo';
import { StatusPage } from '@/ui/StatusPage';
import styles from '@/ui/styles/status-page.module.scss';

const MAX_REPORTED_MESSAGE = 300;

function issueUrl(error: unknown): string {
  const message = (
    error instanceof Error ? `${error.name}: ${error.message}` : String(error)
  ).slice(0, MAX_REPORTED_MESSAGE);
  const params = new URLSearchParams({
    title: `Unexpected error on ${window.location.pathname}`,
    body: [
      '**What I was doing**',
      '',
      '',
      '**Error**',
      '```',
      message,
      '```',
      `Page: ${window.location.pathname}`,
      `Browser: ${navigator.userAgent}`
    ].join('\n')
  });
  return `${REPO_ISSUES_URL}/new?${params.toString()}`;
}

interface ErrorFallbackProps {
  error: unknown;
}

export function ErrorFallback({ error }: ErrorFallbackProps) {
  return (
    <StatusPage
      fullscreen
      role="alert"
      code={t('Unexpected error')}
      title={t('Something went wrong')}
      lead={t(
        "We're sorry for the trouble. This page ran into an unexpected problem, but your saved positions and settings are safe on this device. Reloading the page usually fixes it."
      )}
    >
      <Seo name="Something went wrong" noindex />
      <div className={styles.actions}>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className={`${styles.button} ${styles.primary}`}
        >
          <RefreshCw aria-hidden="true" />
          {t('Reload page')}
        </button>
        <a href="/" className={`${styles.button} ${styles.secondary}`}>
          <Home aria-hidden="true" />
          {t('Back to the editor')}
        </a>
      </div>

      <div className={styles.links}>
        <span className={styles.linksLabel}>
          {t('Still having trouble? Please let us know')}
        </span>
        <a
          href={issueUrl(error)}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.support}
        >
          <Bug aria-hidden="true" />
          {t('Report on GitHub')}
        </a>
        <a href={`mailto:${CONTACT_EMAIL}`} className={styles.support}>
          <Mail aria-hidden="true" />
          {t('Email support')}
        </a>
      </div>
    </StatusPage>
  );
}

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: unknown;
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  override state: ErrorBoundaryState = { error: null, hasError: false };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { error, hasError: true };
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  override render() {
    return this.state.hasError ? (
      <ErrorFallback error={this.state.error} />
    ) : (
      this.props.children
    );
  }
}
