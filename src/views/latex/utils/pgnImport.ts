import { LATEX_MAX_POSITIONS } from 'problemist/latex';
import { parsePgnGames, pgnContinuation, type PgnNode } from 'problemist/pgn';
import { positionFen } from 'problemist/rules';

import { t } from '@/lib/language/translate';
import { createPosition } from '@/modules/latex/project/positions';
import {
  LONG_TEXT_LIMIT,
  type StudioPosition,
  TEXT_LIMIT
} from '@/modules/latex/project/projectModel';

export type PgnPositionMode = 'final' | 'mainline' | 'variations';
interface PgnImportOptions {
  mode: PgnPositionMode;
  includeInitial: boolean;
}
interface PgnImportResult {
  positions: StudioPosition[];
  error: string;
}

export function importPgn(
  text: string,
  options: PgnImportOptions,
  room = LATEX_MAX_POSITIONS
): PgnImportResult {
  try {
    const positions: StudioPosition[] = [];
    for (const game of parsePgnGames(text)) {
      const field = (key: string) => {
        const value = (game.headers.get(key) || '').replace(/^\?$/, '');
        if (value.length > TEXT_LIMIT)
          throw new Error(
            t('The PGN text for {field} exceeds the {limit}-character limit.', {
              field: key,
              limit: TEXT_LIMIT
            })
          );
        return value;
      };
      const add = (node: PgnNode) => {
        if (positions.length >= room)
          throw new Error(
            t(
              'This import exceeds the free diagram slots ({count}). Choose fewer positions.',
              { count: room }
            )
          );
        const remark = node.comments.join(' ');
        if (remark.length > TEXT_LIMIT)
          throw new Error(
            t('A PGN comment exceeds the {limit}-character limit.', {
              limit: TEXT_LIMIT
            })
          );
        const solution = pgnContinuation(node);
        if (solution.length > LONG_TEXT_LIMIT)
          throw new Error(
            t(
              'A PGN continuation exceeds the {limit}-character solution limit.',
              { limit: LONG_TEXT_LIMIT }
            )
          );
        positions.push(
          createPosition(positionFen(node.position), {
            caption: game.result === '*' ? '' : game.result,
            white: field('White'),
            black: field('Black'),
            event: field('Event'),
            date: field('Date'),
            source: field('Site'),
            remark,
            solution,
            captionStyle: 'game'
          })
        );
      };
      if (options.includeInitial) add(game.root);
      if (options.mode === 'variations') {
        const queue = [...game.root.children].reverse();
        while (queue.length > 0) {
          const node = queue.pop()!;
          add(node);
          queue.push(...[...node.children].reverse());
        }
      } else {
        let node = game.root;
        while (node.children[0]) {
          node = node.children[0];
          if (options.mode === 'mainline') add(node);
        }
        if (
          options.mode === 'final' ||
          (!options.includeInitial && node === game.root)
        )
          add(node);
      }
    }
    return { positions, error: '' };
  } catch (error) {
    return {
      positions: [],
      error:
        error instanceof Error ? error.message : t('Could not import the PGN.')
    };
  }
}
