import assert from 'node:assert/strict';
import { test } from 'node:test';
import { retainMarketEvidence, runResearch } from '../server/research.js';
import { cronEndpoint } from '../server/api.js';

const cutoff = '2026-03-10';
const treasuryCsv = 'Date,"3 Mo","6 Mo","1 Yr","10 Yr"\n03/11/2026,4.00,4.00,4.00,4.00\n03/10/2026,3.71,3.68,3.56,4.15';
const dieselPage = `<title>Weekly California No 2 Diesel Retail Prices</title>
  <tr><td class='B6'>&nbsp;&nbsp;2026-Mar</td>
  <td class='B5'>03/02&nbsp;</td><td class='B3'>4.990&nbsp;&nbsp;&nbsp;</td>
  <td class='B5'>03/09&nbsp;</td><td class='B3'>6.096&nbsp;&nbsp;&nbsp;</td>
  <td class='B5'>03/16&nbsp;</td><td class='B3'>6.600&nbsp;&nbsp;&nbsp;</td></tr>`;
const blsPayload = { status: 'REQUEST_SUCCEEDED', Results: { series: [{ seriesID: 'CUUR0000SA0', data: [
  { year: '2026', period: 'M02', value: '326.785' },
  { year: '2026', period: 'M01', value: '325.252' },
  { year: '2025', period: 'M01', value: '317.671' },
] }] } };

function ratePayload(type) {
  return { refRates: [
    { type, effectiveDate: '2026-03-10', percentRate: 3.99 },
    { type, effectiveDate: '2026-03-09', percentRate: type === 'SOFR' ? 3.65 : 3.64 },
    { type, effectiveDate: '2026-03-06', percentRate: 3.63 },
  ] };
}

function mockFeeds(t, substitute = () => null) {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (input, options = {}) => {
    const url = new URL(input);
    requests.push({ url, method: options.method ?? 'GET' });
    assert.equal(options.redirect, 'error');
    assert.ok(options.signal instanceof AbortSignal);
    const alternative = substitute(url, options);
    if (alternative) return alternative;
    if (options.method === 'HEAD') return new Response(null, { status: 200 });
    if (url.hostname === 'home.treasury.gov') return new Response(treasuryCsv, { headers: { 'content-type': 'text/csv' } });
    if (url.hostname === 'api.bls.gov') return Response.json(blsPayload);
    if (url.hostname === 'www.eia.gov') return new Response(dieselPage, { headers: { 'content-type': 'text/html' } });
    if (url.hostname === 'markets.newyorkfed.org') return Response.json(ratePayload(url.pathname.includes('/sofr/') ? 'SOFR' : 'EFFR'));
    throw new Error(`Unexpected external destination ${url.origin}`);
  });
  return requests;
}

const editionRun = () => runResearch('test-edition', { requestedDate: cutoff });

test('research receipt records five data feeds, separate HEAD checks, and exact chronology', async (t) => {
  const requests = mockFeeds(t);
  const report = await editionRun();
  assert.equal(report.schemaVersion, 2);
  assert.equal(report.editionCutoff, cutoff);
  assert.equal(report.evidenceCutoff, cutoff);
  assert.equal(report.evidenceMode, 'edition');
  assert.equal(report.runtimeObservationDate, report.startedAt.slice(0, 10));
  assert.ok(report.observedAt >= report.startedAt);
  assert.equal(report.metrics.feeds, 5);
  assert.equal(report.metrics.fresh, 5);
  assert.equal(report.metrics.linksReachable, 4);
  assert.equal(requests.filter(({ method }) => method === 'HEAD').length, 4);
  assert.equal(report.agents.find(({ id }) => id === 'treasury').observation.date, cutoff);
});

test('March edition uses the January CPI release and computes its like-for-like annual change', async (t) => {
  const requests = mockFeeds(t);
  const { datasets } = await editionRun();
  const { observation } = datasets.find(({ id }) => id === 'cpi-u');
  assert.equal(observation.date, '2026-01-31');
  assert.equal(observation.releaseDate, '2026-02-13');
  assert.equal(observation.value, 325.252);
  assert.equal(observation.comparison.date, '2025-01-31');
  assert.equal(observation.comparison.change.toFixed(1), '2.4');
  assert.match(requests.find(({ url }) => url.hostname === 'api.bls.gov').url.pathname, /^\/publicAPI\/v1\//);
});

test('funding rates exclude same-day effective observations published after the cutoff', async (t) => {
  const requests = mockFeeds(t);
  const { datasets } = await editionRun();
  for (const id of ['sofr', 'effr']) {
    const { observation } = datasets.find((dataset) => dataset.id === id);
    assert.equal(observation.date, '2026-03-09');
    assert.equal(observation.comparison.unit, 'percentage points');
    assert.equal(requests.find(({ url }) => url.pathname.includes(`/${id}/`)).url.searchParams.get('endDate'), '2026-03-09');
  }
});

test('California diesel selects an in-range numeric row and an earlier weekly comparison', async (t) => {
  mockFeeds(t);
  const { datasets } = await editionRun();
  const { observation, unit } = datasets.find(({ id }) => id === 'california-diesel');
  assert.equal(unit, 'USD/gallon');
  assert.equal(observation.date, '2026-03-09');
  assert.equal(observation.value, 6.096);
  assert.equal(observation.comparison.date, '2026-03-02');
  assert.equal(observation.comparison.change.toFixed(3), '1.106');
});

test('reachable regulatory newsrooms leave tax eligibility in human review', async (t) => {
  mockFeeds(t);
  const { agents, metrics } = await editionRun();
  const taxReview = agents.find(({ id }) => id === 'tax-review');
  assert.equal(taxReview.status, 'review-required');
  assert.ok(taxReview.evidence.every((source) => source.status === 'reachable' && source.method === 'HEAD reachability'));
  assert.equal(metrics.reviewQueues, 1);
});

test('research distinguishes stale observations, format changes, and unreachable reference links', async (t) => {
  mockFeeds(t, (url) => {
    if (url.pathname.includes('/effr/')) return Response.json({ refRates: [{ type: 'EFFR', effectiveDate: '2026-02-20', percentRate: 3.64 }] });
    if (url.hostname === 'www.eia.gov') return new Response('{}', { headers: { 'content-type': 'application/json' } });
    if (url.hostname === 'www.census.gov') return new Response(null, { status: 503 });
    return null;
  });
  const report = await editionRun();
  assert.equal(report.status, 'partial');
  assert.equal(report.metrics.stale, 1);
  assert.equal(report.metrics.unavailable, 1);
  assert.equal(report.metrics.linksReachable, 3);
  assert.equal(report.metrics.reviewQueues, 2);
  assert.equal(report.datasets.find(({ id }) => id === 'effr').observation.value, 3.64);
  assert.equal(report.datasets.find(({ id }) => id === 'california-diesel').reason, 'unexpected-content');
});

test('schema errors and HTTP failures retain independent diagnostics without inventing data', async (t) => {
  mockFeeds(t, (url) => {
    if (url.pathname.includes('/sofr/')) return Response.json({ data: [] });
    if (url.hostname === 'www.eia.gov') return new Response(null, { status: 429 });
    return null;
  });
  const { datasets, metrics } = await editionRun();
  assert.equal(datasets.find(({ id }) => id === 'sofr').reason, 'schema-error');
  const diesel = datasets.find(({ id }) => id === 'california-diesel');
  assert.equal(diesel.reason, 'http-error');
  assert.equal(diesel.httpStatus, 429);
  assert.equal(diesel.observation, undefined);
  assert.equal(metrics.fresh, 3);
});

test('arbitrary historic CPI receives no guessed vintage and invalid dates perform no fetch', async (t) => {
  const requests = mockFeeds(t);
  await assert.rejects(runResearch('test-invalid', { requestedDate: '2026-02-30' }), RangeError);
  await assert.rejects(runResearch('test-future', { requestedDate: '9999-12-31' }), RangeError);
  assert.equal(requests.length, 0);
  const { datasets } = await runResearch('test-historical', { requestedDate: '2026-03-09' });
  assert.equal(datasets.find(({ id }) => id === 'cpi-u').reason, 'release-vintage-unverified');
  assert.ok(!requests.some(({ url }) => url.hostname === 'api.bls.gov'));
});

test('retention protects newer public evidence without turning an older run into a fresh update', async (t) => {
  mockFeeds(t);
  const report = await editionRun();
  report.runtimeObservationDate = '2026-03-20';
  const previous = structuredClone(report);
  const previousTreasury = previous.agents.find(({ id }) => id === 'treasury');
  previousTreasury.observation.date = '2026-03-18';
  const previousCpi = previous.datasets.find(({ id }) => id === 'cpi-u');
  previousCpi.observation.date = '2026-02-28';
  const previousDiesel = previous.datasets.find(({ id }) => id === 'california-diesel');
  previousDiesel.source = 'https://example.com/';
  previousDiesel.observation.date = '2026-03-18';
  assert.equal(retainMarketEvidence(report, previous), 2);
  const treasury = report.agents.find(({ id }) => id === 'treasury');
  const cpi = report.datasets.find(({ id }) => id === 'cpi-u');
  assert.equal(treasury.observation.date, '2026-03-18');
  assert.equal(treasury.runObservation.date, cutoff);
  assert.equal(cpi.observation.date, '2026-01-31');
  assert.equal(cpi.retained.observation.date, '2026-02-28');
  assert.equal(report.editionCutoff, cutoff);
  assert.equal(report.metrics.fresh, 5);
});

test('unauthorized scheduled requests stop before any data transfer', async (t) => {
  const requests = mockFeeds(t);
  const response = await cronEndpoint(new Request('https://example.invalid/api/cron/research', {
    headers: { authorization: 'Bearer invalid' },
  }));
  assert.equal(response.status, 401);
  assert.equal(requests.length, 0);
});
