import { type ReactNode } from 'react';

import { fillText, type TextValues } from '@/lib/utils/richText';
import { Link } from '@/ui/Link';

import styles from './styles/rich-text.module.scss';

const TOKEN = /(\*\*.+?\*\*|`[^`]+`|\[\[.+?\]\]|\[[^\]]+\]\([^)]+\))/;
const LINK = /^\[(.+)\]\((.+)\)$/;
const PAGE_ADDRESS = /^\/[^.]*$/;

interface TextLinkProps {
  href: string;
  children: ReactNode;
}

function TextLink({ href, children }: TextLinkProps) {
  if (PAGE_ADDRESS.test(href))
    return (
      <Link href={href} className={styles.link}>
        {children}
      </Link>
    );
  const external = href.startsWith('https:');
  return (
    <a
      href={href}
      className={styles.link}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
    >
      {children}
    </a>
  );
}

function richPart(part: string, key: number): ReactNode {
  if (part.startsWith('**'))
    return (
      <strong key={key} className={styles.term}>
        {part.slice(2, -2)}
      </strong>
    );
  if (part.startsWith('`'))
    return (
      <code key={key} className={styles.code} dir="ltr">
        {part.slice(1, -1)}
      </code>
    );
  if (part.startsWith('[['))
    return (
      <kbd key={key} className={styles.kbd} dir="ltr">
        {part.slice(2, -2)}
      </kbd>
    );
  const [, label, href = ''] = LINK.exec(part) ?? [];
  return (
    <TextLink key={key} href={href}>
      {label}
    </TextLink>
  );
}

interface RichTextProps {
  text: string;
  values?: TextValues;
}

export function RichText({ text, values }: RichTextProps) {
  const parts = fillText(text, values).split(TOKEN);
  return parts.map((part, index) =>
    index % 2 === 1 ? richPart(part, index) : part
  );
}
