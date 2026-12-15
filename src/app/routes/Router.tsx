import { Suspense } from 'react';
import { Route, Switch } from 'wouter';

import { notFound, pages } from './pages';
import styles from './styles/router.module.scss';

export function AppRoutes() {
  return (
    <Suspense
      fallback={
        <div className={styles['fallback']} role="status">
          <span className={styles['board']} aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
          <span className={styles['label']}>Loading</span>
        </div>
      }
    >
      <Switch>
        {Object.entries(pages).map(([path, page]) => (
          <Route key={path} path={path} component={page.Component} />
        ))}
        <Route component={notFound.Component} />
      </Switch>
    </Suspense>
  );
}
