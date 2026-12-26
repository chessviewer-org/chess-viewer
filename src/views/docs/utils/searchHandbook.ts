import { plainText } from '@/lib/utils/richText';
import type { DocBlock } from '@/views/docs/components/DocsBlocks';

import { docHref } from './docHref';

interface DocTopic {
  readonly title: string;
  readonly body: readonly DocBlock[];
}

export interface DocChapter {
  readonly id: string;
  readonly title: string;
  readonly intro: string;
  readonly topics: Readonly<Record<string, DocTopic>>;
}

function blockText(block: DocBlock): string {
  if (typeof block === 'string') return block;
  if ('steps' in block) return block.steps.join(' ');
  if ('bullets' in block) return block.bullets.join(' ');
  if ('pre' in block) return block.pre;
  return [...block.head, ...block.rows.flat()].join(' ');
}

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replaceAll(/\p{M}+/gu, '')
    .toLowerCase()
    .replaceAll(/\p{M}+/gu, '')
    .replaceAll('ı', 'i')
    .replaceAll(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

export function handbookIndex(chapters: readonly DocChapter[]) {
  return chapters.flatMap(({ id, title, intro, topics }) =>
    [
      { id: '', title, body: [intro] },
      ...Object.entries(topics).map(([topicId, topic]) => ({
        id: topicId,
        ...topic
      }))
    ].map((topic) => ({
      href: docHref(id),
      topicId: topic.id,
      title: topic.title,
      chapter: topic.id ? title : '',
      heading: normalize(topic.title),
      text: normalize(
        plainText([topic.title, title, ...topic.body.map(blockText)].join(' '))
      )
    }))
  );
}

export function searchHandbook(
  index: ReturnType<typeof handbookIndex>,
  query: string
) {
  const words = normalize(query).split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const headingMatches = (heading: string) =>
    words.filter((word) => heading.includes(word)).length;
  return index
    .filter(({ text }) => words.every((word) => text.includes(word)))
    .sort((a, b) => headingMatches(b.heading) - headingMatches(a.heading));
}
