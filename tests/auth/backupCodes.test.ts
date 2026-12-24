import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { BackupCodesCard } from '@/modules/auth/mfa/components/BackupCodesCard';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

describe('backup codes', () => {
  afterEach(cleanup);

  function mount(backupCodes: string[], copiedCode: string | null = null) {
    const calls: string[] = [];
    render(
      h(BackupCodesCard, {
        backupCodes,
        copiedCode,
        onCopy: (code: string) => calls.push(code),
        onDownload: () => calls.push('download'),
        onDone: () => calls.push('done')
      })
    );
    return calls;
  }

  test('missing codes are an alert that explains what to do', () => {
    const calls = mount([]);
    assert.match(
      screen.getByRole('alert').textContent,
      /you have no backup codes\. Turn it off and set it up again/
    );
    assert.equal(screen.getAllByRole('button').length, 1);
    user.click(screen.getByRole('button', { name: 'Continue' }));
    assert.deepEqual(calls, ['done']);
  });

  test('each code can be copied and all of them downloaded', () => {
    const calls = mount(['AAAA', 'BBBB'], 'BBBB');
    user.click(screen.getByRole('button', { name: 'Copy AAAA' }));
    user.click(screen.getByRole('button', { name: 'Copied BBBB' }));
    user.click(screen.getByRole('button', { name: /^\s*Download/ }));
    user.click(screen.getByRole('button', { name: 'I have saved them' }));
    assert.deepEqual(calls, ['AAAA', 'BBBB', 'download', 'done']);
  });
});
