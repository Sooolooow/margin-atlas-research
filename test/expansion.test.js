import test from 'node:test';
import assert from 'node:assert/strict';
import { ideaUniverse, ideaUniverseMethod, screenIdeas, screenedIdeaScenario } from '../src/idea-universe.js';
import { equityCriteria, equityUniverse } from '../src/equity-data.js';
import { modelRates, operatorEconomics, operatorModels } from '../src/operator-data.js';

test('all 1,000 ideas are distinct, scored and supplied with sources and gate criteria', () => {
  const { archetypes, buyerApplicationsPerArchetype, deliveryModelsPerApplication, scoreWeights } = ideaUniverseMethod;
  assert.equal(ideaUniverse.length, 1000);
  assert.equal(archetypes * buyerApplicationsPerArchetype * deliveryModelsPerApplication, 1000);
  for (const key of ['id', 'title', 'offer']) assert.equal(new Set(ideaUniverse.map((idea) => idea[key])).size, 1000);
  assert.equal(new Set(ideaUniverse.map((idea) => idea.archetype)).size, archetypes);
  for (const idea of ideaUniverse) {
    assert.ok(idea.launch.low <= idea.launch.base && idea.launch.base <= idea.launch.high);
    assert.equal(idea.score, Math.round(Object.entries(scoreWeights).reduce((sum, [key, weight]) => sum + weight * idea.scoreParts[key], 0) / 100));
    assert.ok(idea.evidence.length > 0 && idea.evidence.every(({ url }) => url.startsWith('https://')));
    assert.ok(idea.ai.checkpoint && idea.test && idea.kill);
    const econ = idea.economics;
    if (econ.price !== null) assert.equal(econ.monthlySurplus, econ.targetUnits * (econ.price - econ.variable) - econ.fixed);
  }
});

test('ideas screen by budget, market and AI readiness, with missing economics last', () => {
  const filtered = screenIdeas(ideaUniverse, { location: 'inland', budget: 10000, minAi: 80 });
  assert.ok(filtered.length > 0 && filtered.length < ideaUniverse.length);
  assert.ok(filtered.every((idea) => idea.markets.includes('inland') && idea.launch.base <= 10000 && idea.ai.readiness >= 80));
  const sorted = screenIdeas(ideaUniverse, { sort: 'surplus' });
  assert.equal(sorted[0].economics.monthlySurplus, 7850);
  assert.equal(sorted.at(-1).economics.monthlySurplus, null);
  const scenario = screenedIdeaScenario(sorted[0]);
  assert.equal(scenario.startup + scenario.reserve, sorted[0].launch.base);
  assert.equal(scenario.demand, sorted[0].economics.targetUnits);
  assert.equal(screenedIdeaScenario(sorted.at(-1)), null);
});

test('stock and fund observations are sourced and fall within the research cutoff', () => {
  assert.deepEqual(equityUniverse.reduce((counts, item) => ({ ...counts, [item.kind]: (counts[item.kind] ?? 0) + 1 }), {}), { Stock: 12, ETF: 4 });
  assert.equal(new Set(equityUniverse.map((item) => item.symbol)).size, equityUniverse.length);
  assert.equal(equityCriteria.reduce((total, item) => total + item.weight, 0), 100);
  for (const item of equityUniverse) {
    assert.match(item.observation.asOf, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(item.observation.asOf <= ideaUniverseMethod.cutoff);
    assert.ok(item.observation.definition && item.evidence.length > 0);
  }
});

test('AI operating model accounts for repeated calls and human review separately', () => {
  for (const item of operatorModels) assert.equal(item.launchLines.reduce((total, [, amount]) => total + amount, 0), item.launch[1]);
  const rate = modelRates.find(({ name }) => name === 'GPT-5.4');
  const result = operatorEconomics({ volume: 40, price: 95, reviewMinutes: 12, reviewerRate: 55, overhead: 640, inputTokens: 20000, outputTokens: 3000, runs: 2 }, rate);
  assert.deepEqual(result, { revenue: 3800, review: 440, inference: 7.6, contribution: 2712.4 });
});
