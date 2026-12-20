import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { revise } from '@/modules/history/store/historyRevision';

import { stubGlobal } from '@tests/support/globals';

import { api, begin, card, newOwner } from './historyOwnerSetup';

async function account() {
  begin();
  const modules = await api();
  const name = newOwner('sync');
  modules.owner.setHistoryOwner(name);
  return { ...modules, name };
}

describe('history sync state', () => {
  test('remote cards are stored once and only real changes are reported', async () => {
    const { db } = await account();
    assert.deepEqual(await db.applyRemoteCards([]), []);
    assert.deepEqual(
      await db.applyRemoteCards([{ card: card(1), version: 3 }]),
      [card(1)]
    );
    assert.deepEqual(
      await db.applyRemoteCards([{ card: card(1), version: 4 }]),
      []
    );
    assert.deepEqual(await db.loadCards(), [card(1)]);
    assert.deepEqual(await db.readOutbox(), []);
  });

  test('a local edit that the server copy lacks stays queued with a new token', async () => {
    const { db } = await account();
    const local = revise(card(2, { title: 'Local' }));
    await db.writeCards([local]);
    const [merged] = await db.applyRemoteCards([{ card: card(2), version: 6 }]);
    assert.equal(merged, undefined);
    assert.deepEqual(await db.loadCards(), [local]);
    assert.deepEqual(await db.readOutbox(), [
      { card: local, version: 6, token: 2 }
    ]);
  });

  test('acknowledgements clear only the pushed token and ignore unknown cards', async () => {
    const { db } = await account();
    await db.writeCards([card(3), card(4)]);
    await db.acknowledgePushed([]);
    await db.acknowledgePushed([
      { id: 3, version: 7, token: 1 },
      { id: 4, version: 8, token: 0 },
      { id: 99, version: 1, token: 1 }
    ]);
    assert.deepEqual(await db.readOutbox(), [
      { card: card(4), version: 8, token: 1 }
    ]);
  });

  test('without IndexedDB nothing is queued, applied or acknowledged', async () => {
    const { db } = await account();
    stubGlobal('indexedDB', undefined);
    assert.deepEqual(
      await db.applyRemoteCards([{ card: card(5), version: 1 }]),
      []
    );
    await db.acknowledgePushed([{ id: 5, version: 1, token: 1 }]);
    assert.deepEqual(await db.readOutbox(), []);
  });
});
