import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  clearPasswordRecovery,
  isPasswordRecoveryPending,
  markPasswordRecovery
} from '@/views/auth/utils/authUtils';

import '@tests/support/domEnvironment';

test('a password reset stays open in this tab until it is finished', () => {
  assert.equal(isPasswordRecoveryPending(), false);
  markPasswordRecovery();
  assert.equal(isPasswordRecoveryPending(), true);
  clearPasswordRecovery();
  assert.equal(isPasswordRecoveryPending(), false);
});
