import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import {
  HistoryFilters,
  type HistoryFilterState
} from '@/modules/history/components/HistoryFilters';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

afterEach(cleanup);

describe('history filters', () => {
  function mount(filters: HistoryFilterState, showStatus = true) {
    const changes: HistoryFilterState[] = [];
    render(
      h(HistoryFilters, {
        filters,
        onFiltersChange: (next: HistoryFilterState) => changes.push(next),
        showStatus,
        tags: ['mate']
      })
    );
    return changes;
  }

  function choose(label: string, index: number) {
    const trigger = screen.getByRole('combobox', { name: label });
    user.click(trigger);
    const list = document.getElementById(
      trigger.getAttribute('aria-controls')!
    )!;
    user.click(list.querySelectorAll('[role="option"]')[index]!);
  }

  test('each choice changes only its own filter', () => {
    const changes = mount({ fenSearch: 'loyd' });
    for (const label of [
      'Filter by status',
      'Filter by type',
      'Filter by tag',
      'Sort order',
      'Filter by source'
    ])
      choose(label, 1);
    assert.deepEqual(
      changes.map((change) => Object.keys(change)),
      ['status', 'kind', 'tag', 'sort', 'source'].map((key) => [
        'fenSearch',
        key
      ])
    );
    assert.equal(changes[2]?.tag, 'mate');
  });

  test('the first choice removes the filter again', () => {
    const changes = mount({ tag: 'mate' });
    choose('Filter by tag', 0);
    assert.deepEqual(changes, [{ tag: undefined }]);
  });

  test('the status is left out where every card has the same one', () => {
    mount({}, false);
    assert.equal(
      screen.queryByRole('combobox', { name: 'Filter by status' }),
      null
    );
  });
});
