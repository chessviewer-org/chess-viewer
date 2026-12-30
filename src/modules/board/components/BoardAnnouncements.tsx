import styles from '@/modules/board/styles/board.module.scss';

interface LiveTextProps {
  text: string;
}

function LiveText({ text }: LiveTextProps) {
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

interface BoardAnnouncementsProps {
  description: string;
  announcement: string;
}

export function BoardAnnouncements({
  description,
  announcement
}: BoardAnnouncementsProps) {
  return (
    <>
      <LiveText text={description} />
      <LiveText text={announcement} />
    </>
  );
}
