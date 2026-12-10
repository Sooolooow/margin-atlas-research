import test from 'node:test';
import assert from 'node:assert/strict';
import { opportunities } from '../src/opportunity-data.js';
import { assumptions, budgetTotals, project, rank, simulate } from '../src/model.js';
import { dailyIdeas } from '../src/research.js';

const region = 'inland';
const item = opportunities[0];

test('no business activity cannot produce success or payback', () => {
  const input = { startup: 0, reserve: 0, demand: 0, price: 0, variable: 0, fixed: 0, debt: 0, tax: 0, ramp: 1, collection: 0, horizon: 12 };
  assert.equal(project(input).success, false);
  assert.equal(project(input).paybackMonth, null);
  assert.equal(simulate(input).rate, null);
  assert.equal(project({ ...input, demand: 2, price: 100 }).success, true);
  assert.equal(project({ ...input, demand: 2, price: 100 }).paybackMonth, null);
});

test('opening reserves are funded once and do not count as consumed launch spending', () => {
  const input = assumptions(item, region);
  assert.equal(input.reserve + input.startup, budgetTotals(item).base);
  assert.equal(project(input).values[0], -input.startup);
  const empty = project({ ...input, startup: 0, reserve: 10000, demand: 0, fixed: 0 });
  assert.equal(empty.cumulative, 0);
  assert.equal(empty.cash, 10000);
});

test('collection lag changes liquidity, on-time and no-cash scenarios remain distinct', () => {
  const input = { startup: 1000, reserve: 1000, demand: 5, ramp: 1, price: 150, variable: 70, fixed: 0, debt: 0, tax: 0, collection: 0 };
  const early = project(input);
  const late = project({ ...input, collection: 4 });
  assert.equal(early.success, true);
  assert.equal(late.success, false);
  assert.ok(late.cumulative > 0);
  assert.equal(late.minimumCash, -400);
});

test('ranking respects budget, regional ratings and latest dated user evidence', () => {
  assert.equal(rank(opportunities, region, 100000, 15)[0].id, item.id);
  assert.notEqual(rank(opportunities, region, 20000, 15)[0].id, item.id);
  const updates = [{ region, id: item.id, criterion: 0, value: 0 }];
  assert.equal(rank(opportunities, region, 100000, 15, updates).find(({ id }) => id === item.id).locationRatings[0], 0);
  assert.equal(rank(opportunities, 'phoenix', 100000, 15, updates).find(({ id }) => id === item.id).locationRatings[0], item.ratings.phoenix[0]);
});

test('scenario outputs are deterministic and estimated percentiles are ordered', () => {
  const input = assumptions(item, region);
  const result = simulate(input);
  assert.deepEqual(result, simulate(input));
  assert.ok(result.p10 <= result.p50 && result.p50 <= result.p90);
  assert.equal(result.breakEvenUnits, 12);
  assert.equal(simulate({ ...input, price: 0 }).breakEvenUnits, null);
});

test('the horizon extends the projection and cash break-even includes taxes on operating income', () => {
  const input = { ...assumptions(item, region), price: 150, variable: 100, fixed: 1000, debt: 1000, tax: 30, horizon: 36 };
  const result = simulate(input);
  assert.equal(result.scenarios[1].values.length, 37);
  assert.equal(result.breakEvenUnits, 49);
});

test('briefing rotation changes across days and supports historical dates', () => {
  assert.notDeepEqual(dailyIdeas('2026-03-09'), dailyIdeas('2026-03-10'));
  assert.equal(dailyIdeas('2020-02-29').length, 3);
});
