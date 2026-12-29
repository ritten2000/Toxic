import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Account, formatCode, type Snapshot } from '../src/online/Account.ts';

/** The storage as the database behaves. */
function store() {
  const players = new Map<string, { name: string; save: object; rev: number }>();
  let online = true;
  return {
    players,
    connect: (on: boolean) => (online = on),
    call: (fn: string, args: object): Promise<unknown> => {
      if (!online) return Promise.reject(new Error('offline'));
      const a = args as { p_code: string; p_name: string; p_save: object; p_rev: number };
      if (fn === 'player_create') {
        const code = `47FLAK7M2P${players.size + 2}`;
        players.set(code, { name: a.p_name, save: structuredClone(a.p_save), rev: 1 });
        return Promise.resolve({ code, rev: 1 });
      }
      const p = players.get(a.p_code);
      if (fn === 'player_delete') return Promise.resolve(players.delete(a.p_code));
      if (!p) return Promise.resolve(null);
      if (fn === 'player_load') return Promise.resolve(structuredClone(p));
      if (p.rev !== a.p_rev) return Promise.resolve({ conflict: true, ...structuredClone(p) });
      players.set(a.p_code, { name: a.p_name, save: structuredClone(a.p_save), rev: p.rev + 1 });
      return Promise.resolve({ rev: p.rev + 1 });
    },
  };
}

function device(call: ReturnType<typeof store>['call'], money: number) {
  const own = { name: 'Flavie', save: { money } };
  const account = new Account(() => ({ ...own, laps: {} }), (other: Snapshot) => Object.assign(own, other), call);
  const earn = async (to: number): Promise<void> => {
    own.save = { money: to };
    account.changed();
    await account.push();
  };
  return { own, account, earn };
}

const calm = (): boolean => true;

test('a player code brings a career to another device and back', async () => {
  const s = store();
  const phone = device(s.call, 500);
  await phone.account.create('Flavie');
  assert.equal(phone.account.code, '47FLA-K7M2P2');
  assert.equal(phone.account.noted, false, 'the player still has to save it');
  await phone.earn(900);
  const laptop = device(s.call, 1);
  assert.equal(await laptop.account.find('47FLA-WRONG9'), null);
  const found = await laptop.account.find(' 47fla k7m2p2 ');
  assert.equal(laptop.account.code, null, 'nothing changes before the player agrees');
  found!.enter();
  assert.deepEqual(laptop.own.save, { money: 900 });
  await laptop.earn(1500);
  await phone.account.pull(() => false);
  assert.deepEqual(phone.own.save, { money: 900 }, 'not in the middle of a race');
  await phone.account.pull(calm);
  assert.deepEqual(phone.own.save, { money: 1500 });
  assert.equal(phone.account.state, 'saved');
});

test('without a connection nothing is lost', async () => {
  const s = store();
  const phone = device(s.call, 500);
  s.connect(false);
  await assert.rejects(phone.account.create('Flavie'));
  assert.equal(phone.account.code, null);
  s.connect(true);
  await phone.account.create('Flavie');
  await phone.account.push();
  s.connect(false);
  await phone.earn(700);
  assert.equal(phone.account.state, 'offline');
  s.connect(true);
  await phone.account.pull(calm);
  assert.equal(phone.account.state, 'saved');
  assert.deepEqual([...s.players.values()][0]!.save, { money: 700 });
});

test('when two devices went on apart the player chooses', async () => {
  for (const mine of [true, false]) {
    const s = store();
    const phone = device(s.call, 500);
    await phone.account.create('Flavie');
    await phone.account.push();
    const laptop = device(s.call, 1);
    (await laptop.account.find(phone.account.code!))!.enter();
    s.connect(false);
    await phone.earn(700);
    s.connect(true);
    await laptop.earn(800);
    await phone.account.pull(calm);
    assert.equal(phone.account.state, 'conflict');
    assert.deepEqual(phone.account.conflict!.save, { money: 800 });
    assert.deepEqual([...s.players.values()][0]!.save, { money: 800 }, 'nothing overwritten');
    phone.account.choose(mine);
    await phone.account.push();
    const expected = { money: mine ? 700 : 800 };
    assert.deepEqual(phone.own.save, expected);
    assert.deepEqual([...s.players.values()][0]!.save, expected);
    assert.equal(phone.account.state, 'saved');
  }
});

test('a deleted code leaves the career on the device', async () => {
  const s = store();
  const phone = device(s.call, 500);
  await phone.account.create('Flavie');
  const code = phone.account.code!;
  await phone.account.remove();
  assert.equal(phone.account.code, null);
  assert.equal(await phone.account.find(code), null);
  assert.deepEqual(phone.own.save, { money: 500 });
  assert.equal(formatCode('47FLAK7M2PX'), '47FLA-K7M2PX');
});
