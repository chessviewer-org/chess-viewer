import styles from '@/components/interactions/Board/styles/board.module.scss';

export function BoardAnnouncements({
  description,
  announcement
}: {
  description: string;
  announcement: string;
}) {
  return (
    <>
      {[description, announcement].map((text, index) => (
        <div
          key={index === 0 ? 'description' : 'announcement'}
          className={styles.visuallyHidden}
          aria-live="polite"
          aria-atomic="true"
        >
          {text}
        </div>
      ))}
    </>
  );
}
