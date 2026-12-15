import { Link } from 'wouter';

import { Home } from '@/assets/icons';
import { Seo } from '@/shared/ui/Seo';
import { StatusPage } from '@/shared/ui/StatusPage';
import styles from '@/shared/ui/styles/status-page.module.scss';

const LINKS = [
  ['/', 'Standard editor'],
  ['/fairy-chess', 'Fairy chess'],
  ['/latex', 'LaTeX'],
  ['/about', 'About']
] as const;

function NotFoundPage() {
  return (
    <StatusPage
      code="Error 404"
      title="Page not found"
      lead="The page you are looking for does not exist or has been moved."
    >
      <Seo name="Page Not Found" noindex />
      <div className={styles['actions']}>
        <Link href="/" className={`${styles['button']} ${styles['primary']}`}>
          <Home aria-hidden="true" />
          Back to the editor
        </Link>
      </div>

      <nav aria-label="Popular pages" className={styles['links']}>
        <span className={styles['linksLabel']}>Popular pages</span>
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href}>
            {label}
          </Link>
        ))}
      </nav>
    </StatusPage>
  );
}
export default NotFoundPage;
