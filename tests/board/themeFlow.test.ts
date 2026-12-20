import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { resetBrowser, settle, visit } from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';

beforeEach(resetBrowser);
afterEach(cleanup);

function themeTiles() {
  return screen
    .getAllByRole('button')
    .map((button) => button.getAttribute('aria-label') ?? '')
    .filter((label) => /^Apply .* theme$/.test(label));
}

function stored() {
  return JSON.parse(
    localStorage.getItem('custom-theme-presets') ?? '[]'
  ) as Array<{
    name: string;
    light: string;
    dark: string;
  }>;
}

async function lastThemePage() {
  user.click(
    screen
      .getByRole('navigation', { name: 'Board theme pages' })
      .querySelector('[aria-label="Page 2 of 2"]')!
  );
  await settle();
}

async function createTheme(name: string, hue = '200') {
  await lastThemePage();
  user.click(screen.getByRole('button', { name: 'Create a custom theme' }));
  await settle();
  user.type(screen.getByRole('slider', { name: 'Hue' }), hue);
  user.type(screen.getByRole('textbox', { name: 'Theme name' }), name);
  user.click(screen.getByRole('button', { name: 'Save' }));
  await settle();
}

describe('Custom board themes', () => {
  test('saves a theme with the edited colours at the end of the presets', async () => {
    await visit('/export');
    await createTheme('Evening');
    assert.deepEqual(
      stored().map(({ name, light, dark }) => ({ name, light, dark })),
      [{ name: 'Evening', light: '#b5dcf0', dark: '#b58863' }]
    );
    await lastThemePage();
    assert.equal(themeTiles().at(-1), 'Apply Evening theme');
  });

  test('a theme without a name gets the next custom name', async () => {
    await visit('/export');
    await createTheme('');
    assert.equal(stored()[0]!.name, 'Custom 1');
  });

  test('refuses a second theme with the same colours', async () => {
    await visit('/export');
    await createTheme('Evening');
    await createTheme('Again');
    assert.equal(stored().length, 1);
    assert.equal(
      screen.getByRole('alert').textContent,
      'This color pair already exists: "Evening"'
    );
  });

  test('renames and deletes a custom theme', async () => {
    await visit('/export');
    await createTheme('Evening');
    await lastThemePage();
    user.click(screen.getByRole('button', { name: 'Edit Evening' }));
    await settle();
    assert.match(document.querySelector('main')!.textContent, /Edit theme/);
    const name = screen.getByRole('textbox', { name: 'Theme name' });
    assert.equal(name.value, 'Evening');
    user.type(name, 'Night');
    user.click(screen.getByRole('button', { name: 'Save' }));
    await settle();
    assert.deepEqual(
      stored().map((theme) => theme.name),
      ['Night']
    );
    await lastThemePage();
    user.click(screen.getByRole('button', { name: 'Delete Night' }));
    await settle();
    assert.deepEqual(stored(), []);
  });

  test('closing the editor returns to the presets without saving', async () => {
    await visit('/export');
    await lastThemePage();
    user.click(screen.getByRole('button', { name: 'Create a custom theme' }));
    await settle();
    user.click(
      screen.getByRole('button', { name: 'Close and return to presets' })
    );
    await settle();
    assert.equal(screen.queryByRole('textbox', { name: 'Theme name' }), null);
    assert.deepEqual(stored(), []);
  });
});
