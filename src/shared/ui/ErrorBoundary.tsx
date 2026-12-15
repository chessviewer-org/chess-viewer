import React from 'react';

import { Bug, Home, Mail, RefreshCw } from '@/assets/icons';
import {
  CONTACT_EMAIL,
  REPO_ISSUES_URL
} from '@/shared/constants/projectLinks';
import { Seo } from '@/shared/ui/Seo';
import { StatusPage } from '@/shared/ui/StatusPage';
import styles from '@/shared/ui/styles/status-page.module.scss';
import { logger } from '@/shared/utils/logger';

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

export function ErrorFallback({ error }: { error: unknown }) {
  return (
    <StatusPage
      fullscreen
      role="alert"
      code="Unexpected error"
      title="Something went wrong"
      lead="We're sorry for the trouble. This page ran into an unexpected problem, but your saved positions and settings are safe on this device. Reloading the page usually fixes it."
    >
      <Seo name="Something went wrong" noindex />
      <div className={styles['actions']}>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className={`${styles['button']} ${styles['primary']}`}
        >
          <RefreshCw aria-hidden="true" />
          Reload page
        </button>
        <a href="/" className={`${styles['button']} ${styles['secondary']}`}>
          <Home aria-hidden="true" />
          Back to the editor
        </a>
      </div>

      <div className={styles['links']}>
        <span className={styles['linksLabel']}>
          Still having trouble? Please let us know
        </span>
        <a
          href={issueUrl(error)}
          target="_blank"
          rel="noopener noreferrer"
          className={styles['support']}
        >
          <Bug aria-hidden="true" />
          Report on GitHub
        </a>
        <a href={`mailto:${CONTACT_EMAIL}`} className={styles['support']}>
          <Mail aria-hidden="true" />
          Email support
        </a>
      </div>
    </StatusPage>
  );
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  error: unknown;
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  override state: ErrorBoundaryState = { error: null, hasError: false };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { error, hasError: true };
  }

  override componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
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
