import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createElement as h } from 'react';

import { fitPanel, usePanelFit } from '@/modules/editor/hooks/usePanelFit';
import { HistoryToolbar } from '@/modules/history/components/HistoryToolbar';
import { Checkbox } from '@/ui/Checkbox';
import { Segmented } from '@/ui/form/Segmented';
import { Switch } from '@/ui/Switch';

import { renderHook } from '@tests/support/dom';
import { render, screen, user } from '@tests/support/domEnvironment';

import { recorder } from './componentSetup';

describe('Segmented', () => {
  const options = [
    { value: 'a4', label: 'A4' },
    { value: 'a5', label: 'A5', hint: 'Half of A4.' }
  ];
  const paper = (
    value: string,
    onChange: (value: string) => void,
    disabled = false
  ) =>
    h(Segmented<string>, {
      label: 'Paper',
      value,
      options,
      onChange,
      disabled
    });

  test('marks only the current option as pressed and labels the group', () => {
    render(paper('a4', () => {}));
    assert.equal(screen.getByRole('group', { name: 'Paper' }).localName, 'div');
    assert.deepEqual(
      screen
        .getAllByRole('button')
        .map((button) => [
          button.textContent,
          button.getAttribute('aria-pressed')
        ]),
      [
        ['A4', 'true'],
        ['A5', 'false']
      ]
    );
  });

  test('reports the clicked option and shows its hint once it is current', () => {
    const { calls, record } = recorder<string>();
    const view = render(paper('a4', record));
    user.click(screen.getByRole('button', { name: 'A5' }));
    assert.deepEqual(calls, ['a5']);
    assert.equal(screen.queryByText('Half of A4.'), null);
    view.rerender(paper('a5', record));
    assert.equal(screen.getByText('Half of A4.').localName, 'p');
  });

  test('ignores clicks while disabled', () => {
    const { calls, record } = recorder<string>();
    render(paper('a4', record, true));
    user.click(screen.getByRole('button', { name: 'A5' }));
    assert.deepEqual(calls, []);
  });
});

describe('Switch', () => {
  test('is named by its label, described by its description and toggles', () => {
    const { calls, record } = recorder<boolean>();
    render(
      h(Switch, {
        label: 'Coordinates',
        description: 'Show file letters.',
        checked: false,
        onChange: record
      })
    );
    const control = screen.getByRole('switch', { name: 'Coordinates' });
    assert.equal(control.getAttribute('aria-checked'), 'false');
    const description = control.getAttribute('aria-describedby') ?? '';
    assert.equal(
      document.querySelector(`#${description}`)?.textContent,
      'Show file letters.'
    );
    user.click(control);
    assert.deepEqual(calls, [true]);
  });

  test('reports false when switched off and nothing when disabled', () => {
    const { calls, record } = recorder<boolean>();
    const rules = (disabled: boolean) =>
      h(Switch, {
        'aria-label': 'Rules',
        checked: true,
        onChange: record,
        disabled
      });
    const view = render(rules(false));
    user.click(screen.getByRole('switch', { name: 'Rules' }));
    view.rerender(rules(true));
    user.click(screen.getByRole('switch', { name: 'Rules' }));
    assert.deepEqual(calls, [false]);
  });
});

describe('Checkbox', () => {
  test('is labelled by its text and forwards the change event', () => {
    const { calls, record } = recorder<boolean>();
    render(
      h(Checkbox, {
        label: 'Enforce chess rules',
        checked: false,
        onChange: (event) => record(event.currentTarget.checked)
      })
    );
    user.click(screen.getByRole('checkbox', { name: 'Enforce chess rules' }));
    assert.deepEqual(calls, [true]);
  });
});

describe('HistoryToolbar', () => {
  const toolbar = (props: Partial<Parameters<typeof HistoryToolbar>[0]>) =>
    h(HistoryToolbar, {
      activeTab: 'active',
      total: 5,
      shown: 5,
      selectedCount: 0,
      allFavorite: false,
      onSelectAll: () => {},
      onClearSelection: () => {},
      onFavorite: () => {},
      onArchive: () => {},
      onReactivate: () => {},
      onDelete: () => {},
      onExport: () => {},
      onImport: () => {},
      ...props
    });

  test('counts positions with the right plural', () => {
    const view = render(toolbar({ total: 1, shown: 1 }));
    assert.equal(screen.getByText(/position/).textContent, '1 position');
    view.rerender(toolbar({ total: 39, shown: 2 }));
    assert.equal(screen.getByText(/position/).textContent, '2 of 39 positions');
  });

  test('offers favorite and archive for a selection outside the archive', () => {
    const { calls, record } = recorder<string>();
    render(
      toolbar({
        selectedCount: 2,
        allFavorite: true,
        onFavorite: () => record('favorite'),
        onArchive: () => record('archive'),
        onClearSelection: () => record('clear')
      })
    );
    assert.equal(screen.getByText('2 selected').localName, 'p');
    assert.equal(screen.queryByRole('button', { name: 'Delete' }), null);
    user.click(screen.getByRole('button', { name: 'Unfavorite' }));
    user.click(screen.getByRole('button', { name: 'Archive' }));
    user.click(screen.getByRole('button', { name: 'Clear' }));
    assert.deepEqual(calls, ['favorite', 'archive', 'clear']);
  });

  test('offers reactivate and delete for an archived selection', () => {
    const { calls, record } = recorder<string>();
    render(
      toolbar({
        activeTab: 'archive',
        selectedCount: 1,
        onReactivate: () => record('reactivate'),
        onDelete: () => record('delete')
      })
    );
    assert.equal(screen.queryByRole('button', { name: 'Favorite' }), null);
    user.click(screen.getByRole('button', { name: 'Reactivate' }));
    user.click(screen.getByRole('button', { name: 'Delete' }));
    assert.deepEqual(calls, ['reactivate', 'delete']);
  });
});

describe('usePanelFit', () => {
  function panel(target: string, natural: number, shrink: number) {
    const element = document.createElement('div');
    element.style.minHeight = target;
    const fit = () =>
      parseFloat(element.style.getPropertyValue('--panel-fit') || '0');
    Object.defineProperties(element, {
      clientHeight: {
        get: () => Math.max(parseFloat(target), natural - fit() * shrink)
      },
      scrollHeight: {
        get: () => Math.max(parseFloat(target), natural - fit() * shrink)
      }
    });
    return { element, fit };
  }

  test('shrinks the panel unit until the content ends with the board', () => {
    const { element, fit } = panel('400px', 430, 0.6);
    const applied = fitPanel(element);
    assert.equal(applied, fit());
    assert.ok(
      430 - applied * 0.6 - 400 <= 0.5,
      `left ${430 - applied * 0.6 - 400}px`
    );
    assert.ok(applied > 49 && applied < 50.1, `applied ${applied}px`);
  });

  test('applies nothing when the content already fits or the panel is stacked', () => {
    assert.equal(
      fitPanel(panel('400px', 380, 0.6).element as unknown as HTMLElement),
      0
    );
    assert.equal(
      fitPanel(panel('0px', 380, 0.6).element as unknown as HTMLElement),
      0
    );
  });

  test('removes its correction when the panel unmounts', () => {
    const { element, fit } = panel('400px', 410, 1);
    const hook = renderHook(() =>
      usePanelFit({ current: element }, 'standard')
    );
    assert.equal(fit(), 10);
    hook.unmount();
    assert.equal(element.style.getPropertyValue('--panel-fit'), '');
  });
});
