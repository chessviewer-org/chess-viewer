import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { CONDITION_GRAMMAR } from 'problemist/popeye';
import { createElement as h } from 'react';

import { KeywordGroup } from '@/modules/fairy/KeywordGroup';

import { KEYWORDS } from '@tests/support/appDataFixtures';
import { cleanup, render, screen } from '@tests/support/domEnvironment';

afterEach(cleanup);

test('a group of keywords is marked wrong only when it has an error', () => {
  const invalid = (error: string | null) => {
    render(
      h(KeywordGroup, {
        id: 'conditions',
        label: 'Conditions',
        hint: 'One or more',
        error,
        noun: 'condition',
        keywords: KEYWORDS,
        grammar: CONDITION_GRAMMAR,
        value: '',
        onChange: () => {}
      })
    );
    const mark = screen.getByRole('combobox').getAttribute('aria-invalid');
    cleanup();
    return mark;
  };
  assert.deepEqual([invalid(null), invalid('Unknown')], [null, 'true']);
});
