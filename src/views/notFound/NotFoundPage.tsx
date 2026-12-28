import { Home } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import { Link } from '@/ui/Link';
import { Seo } from '@/ui/Seo';
import { StatusPage } from '@/ui/StatusPage';
import styles from '@/ui/styles/status-page.module.scss';

const LINKS = [
  ['/', 'Standard editor'],
  ['/fairy-chess', 'Fairy chess'],
  ['/latex', 'LaTeX Studio'],
  ['/about', 'About']
] as const;

function NotFoundPage() {
  return (
    <StatusPage
      code={t('Error 404')}
      title={t('Page not found')}
      lead={t('The page you are looking for does not exist or has been moved.')}
    >
      <Seo name="Page Not Found" noindex />
      <div className={styles.actions}>
        <Link href="/" className={`${styles.button} ${styles.primary}`}>
          <Home aria-hidden="true" />
          {t('Back to the editor')}
        </Link>
      </div>

      <nav aria-label={t('Popular pages')} className={styles.links}>
        <span className={styles.linksLabel}>{t('Popular pages')}</span>
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href}>
            {t(label)}
          </Link>
        ))}
      </nav>
    </StatusPage>
  );
}
export default NotFoundPage;
