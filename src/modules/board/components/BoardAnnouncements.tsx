import styles from '@/modules/board/styles/board.module.scss';

function LiveText({ text }: { text: string }) {
  return (
    <div
      className={styles.visuallyHidden}
      aria-live="polite"
      aria-atomic="true"
    >
      {text}
    </div>
  );
}

export function BoardAnnouncements({
  description,
  announcement
}: {
  description: string;
  announcement: string;
}) {
  return (
    <>
      <LiveText text={description} />
      <LiveText text={announcement} />
    </>
  );
}
