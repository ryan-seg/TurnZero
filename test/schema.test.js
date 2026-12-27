import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { SAMPLE_CASCADIA_MD } from '../src/authoring-text.js';
import {
  getActiveSetupSteps, interpolateHtml, matchesSearchQuery, normalizeGameObject,
  parseGameJson, parseOutline, safeExternalUrl, uniqueId, validateGameSchema,
} from '../src/schema.js';

const dir = new URL('../src/games/', import.meta.url);
const games = readdirSync(dir).map((f) => [f, JSON.parse(readFileSync(new URL(f, dir), 'utf8'))]);
const minimal = { name: 'X', minPlayers: 2, maxPlayers: 4, setupSteps: [{ title: 'a' }], phases: [{ name: 'b' }] };

for (const [file, game] of games) {
  test(`${file}: valid, and every placeholder has a value at every player count`, () => {
    assert.deepEqual(validateGameSchema(game).errors, []);
    assert.equal(`${game.id}.json`, file);
    assert.deepEqual(normalizeGameObject(game).phases.length, game.phases.length);
    for (let n = game.minPlayers; n <= game.maxPlayers; n++) {
      const used = JSON.stringify({ ...game, setupSteps: getActiveSetupSteps(game, n, null), dynamicVars: null });
      assert.doesNotMatch(interpolateHtml(used, game, n), /\{\{/, `${n} players`);
    }
    const optionIds = game.options.map((o) => o.id);
    for (const s of game.setupSteps) if (s.requireOption) assert.ok(optionIds.includes(s.requireOption));
  });
}

test('validation rejects bad player counts and unsafe links', () => {
  assert.equal(validateGameSchema(minimal).valid, true);
  assert.equal(validateGameSchema({ ...minimal, maxPlayers: 1e9 }).valid, false);
  assert.equal(validateGameSchema({ ...minimal, maxPlayers: 1 }).valid, false);
  assert.equal(validateGameSchema({ ...minimal, resources: { manualUrl: 'javascript:alert(1)' } }).valid, false);
  assert.equal(validateGameSchema(null).valid, false);
  assert.equal(safeExternalUrl('javascript:alert(1)'), '');
});

test('normalizing survives junk and drops blank rows', () => {
  const g = normalizeGameObject({
    ...minimal,
    id: "x'); alert(1); ('",
    phases: [null, { name: 'P', actions: [{ name: '' }, { name: 'Go' }], gotchaGate: ['', 'check'] }],
    dynamicVars: { 'bad key!': { byPlayerCount: { 2: 0, evil: 'x' } } },
    triggers: 'nope',
  });
  assert.match(g.id, /^[a-z0-9-]+$/);
  assert.equal(g.phases.length, 1);
  assert.deepEqual(g.phases[0].actions.map((a) => a.name), ['Go']);
  assert.deepEqual(g.phases[0].gotchaGate, ['check']);
  assert.deepEqual(g.dynamicVars.badkey.byPlayerCount, { 2: '0' });
  assert.deepEqual(g.triggers, []);
});

test('interpolation escapes HTML and fills values', () => {
  const g = { dynamicVars: { hand: { byPlayerCount: { 3: '<b>5</b>' } } } };
  const html = interpolateHtml('<i> {{hand}} {{players}} {{nope}} <<pilot:Blue>>', g, 3);
  assert.ok(!html.includes('<i>') && !html.includes('<b>'));
  assert.match(html, /&lt;b&gt;5/);
  assert.match(html, />3<\/span>/);
  assert.match(html, /\{\{nope\}\}/);
  assert.match(html, /<span class="pilot-pill">Blue<\/span>/);
});

test('setup steps filter by player count and option', () => {
  const g = { setupSteps: [{ playerCounts: [2] }, { requireOption: 'fuel' }, {}] };
  assert.equal(getActiveSetupSteps(g, 3, {}).length, 1);
  assert.equal(getActiveSetupSteps(g, 2, { fuel: true }).length, 3);
});

test('search matches tags and player counts', () => {
  const g = { name: 'Sky', minPlayers: 2, maxPlayers: 2, isCoop: true };
  assert.ok(matchesSearchQuery(g, 'co-op'));
  assert.ok(matchesSearchQuery(g, '2p'));
  assert.ok(!matchesSearchQuery(g, '4 players'));
});

test('JSON may be wrapped in a code fence', () => {
  assert.deepEqual(parseGameJson('Here you go:\n```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(parseGameJson('{"a":1}'), { a: 1 });
});

test('outline parser', () => {
  const g = parseOutline(SAMPLE_CASCADIA_MD);
  assert.equal(g.name, 'Cascadia');
  assert.deepEqual([g.minPlayers, g.maxPlayers], [1, 4]);
  assert.equal(g.setupSteps.length, 4);
  assert.deepEqual(g.phases.map((p) => p.actions.length), [2, 2]);
  assert.equal(g.phases[0].name, 'Draft a Tile + Token Pair');
  assert.equal(g.triggers.length, 3);
  assert.equal(g.endGame.checklist.length, 3);
  assert.ok(validateGameSchema(g).valid);

  const small = parseOutline('# Duel\nPlayers: 2\n## Setup\n4 tiles each\n2. Shuffle');
  assert.deepEqual([small.minPlayers, small.maxPlayers], [2, 2]);
  assert.deepEqual(small.setupSteps.map((s) => s.instruction), ['4 tiles each', 'Shuffle']);
});

test('uniqueId', () => assert.equal(uniqueId('a', ['a', 'a-2']), 'a-3'));
