import assert from 'node:assert/strict';
import test from 'node:test';
import { assessRisk, discoveryLinks, evidenceSources, pilotFields, riskChecks, screenPilot } from '../src/decision-evidence.js';

const base = Object.fromEntries(pilotFields.map(([key, , number]) => [key, number]));

test('decision review 1 · unknown checks cannot yield a reviewed status', () => {
  assert.deepEqual(assessRisk({}, 'Property'), { matches: [], reviewed: 0, level: 'incomplete', remaining: 3, total: 3 });
});

test('decision review 2 · payment and signing flags take precedence over other checks', () => {
  assert.equal(assessRisk({ wire: 'flag', sender: 'checked', rent: 'flag' }, 'Property').level, 'pause');
  assert.equal(assessRisk({ credit: 'flag' }, 'Tax').level, 'pause');
});

test('decision review 3 · rent reconciliation triggers evidence review', () => {
  const result = assessRisk({ rent: 'flag' }, 'Property');
  assert.equal(result.level, 'review');
  assert.match(result.matches[0].next, /leases.*ledgers.*deposits/);
});

test('decision review 4 · state labels describe only selected deal checks', () => {
  const result = assessRisk({ wire: 'flag', register: 'checked', invest: 'checked', other: 'checked' }, 'Stocks');
  assert.equal(result.total, 2);
  assert.equal(result.level, 'reviewed');
  assert.deepEqual(result.matches, []);
});

test('decision review 5 · each warning points to a named HTTPS evidence record', () => {
  assert.equal(new Set(evidenceSources.map(({ name }) => name)).size, evidenceSources.length);
  for (const { source } of riskChecks) assert.ok(evidenceSources.some(({ name, url }) => name === source && new URL(url).protocol === 'https:'));
});

test('decision review 6 · discovery handoffs encode a single public query at nine known destinations', () => {
  const query = '6 units & rent? #Phoenix';
  const links = discoveryLinks(` ${query} `);
  assert.equal(links.length, 9);
  assert.equal(new Set(links.map(({ url }) => new URL(url).hostname)).size, 9);
  for (const { url } of links) assert.deepEqual([...new URL(url).searchParams.values()], [query]);
  assert.deepEqual(discoveryLinks('  '), []);
});

test('decision review 7 · gross selling price cannot substitute for contribution or launch cost', () => {
  assert.deepEqual(screenPilot({ ...base, signed: 4 }), {
    contribution: 650, required: 5, expectedNet: -400, firstMonthCost: 3000, margin: 650 / 1500, stage: 'Close the funding gap',
  });
});

test('decision review 8 · cash runway retains distinct demand, funding, and economics statuses', () => {
  assert.equal(screenPilot(base).stage, 'Test paid demand');
  assert.match(screenPilot({ ...base, signed: 5 }).stage, /Verify timing/);
  const unprofitable = screenPilot({ ...base, price: 500, signed: 20 });
  assert.equal(unprofitable.required, null);
  assert.equal(unprofitable.stage, 'Rework the economics');
});

test('decision review 9 · cents are precise at the break-even threshold', () => {
  assert.equal(screenPilot({ price: .3, cost: .1, acquisition: .1, setup: .3, overhead: 0, signed: 0 }).required, 3);
});

test('decision review 10 · empty, non-finite and fractional order inputs remain invalid', () => {
  for (const input of [{ price: '' }, { price: 0 }, { signed: .5 }, { cost: -1 }, { overhead: Infinity }, { setup: 1e10 }]) {
    assert.equal(screenPilot({ ...base, ...input }), null);
  }
});
