import assert from 'node:assert/strict';
import test from 'node:test';
import { equityUniverse } from '../src/equity-data.js';
import { cutoff } from '../src/model.js';
import { caseValuation, fundTradingScenario, referenceMatches, stockEvidence, validEvidenceUrl, validObservationDate } from '../src/stock-evidence.js';

test('every security has cutoff-valid primary disclosure dates and unique records', () => {
  assert.deepEqual(Object.keys(stockEvidence).sort(), equityUniverse.map(({ symbol }) => symbol).sort());
  for (const item of equityUniverse) {
    const sources = stockEvidence[item.symbol].documents;
    assert.ok(sources.length);
    assert.equal(new Set(sources.map(({ url }) => url)).size, sources.length);
    for (const { label, date, url } of sources) {
      assert.ok(label && validEvidenceUrl(url));
      assert.ok(validObservationDate(date) && date <= cutoff && date >= item.observation.asOf);
    }
  }
});

test('issuer comparables are paired and funds have disclosed indexes and fees', () => {
  for (const { kind, symbol } of equityUniverse) {
    const evidence = stockEvidence[symbol];
    assert.ok(evidence.monitor && evidence.rethink);
    if (kind === 'ETF') {
      assert.ok(evidence.index && Number.isInteger(evidence.expenseBps) && evidence.expenseBps > 0);
    } else {
      const { prior, recent, periods, context } = evidence.metric;
      assert.ok(Number.isFinite(prior) && Number.isFinite(recent) && periods.length === 2 && context);
    }
  }
});

test('post-close release and SEC filing dates remain separate', () => {
  assert.deepEqual(stockEvidence.V.documents.map(({ date }) => date), ['2026-01-30', '2026-01-29']);
  assert.deepEqual(stockEvidence.AMZN.documents.map(({ date }) => date), ['2026-02-06', '2026-02-05']);
  assert.deepEqual(stockEvidence.COST.documents.map(({ date }) => date), ['2026-03-05']);
});

test('stock sensitivity derives three prices and the multiple required by the reference', () => {
  assert.deepEqual(caseValuation({ basis: 5, downside: 10, base: 20, upside: 25 }, 100), {
    requiredMultiple: 20,
    cases: [
      { price: 50, change: -50 },
      { price: 100, change: 0 },
      { price: 125, change: 25 },
    ],
  });
});

test('stock scenarios still work before a quote is attached', () => {
  const result = caseValuation({ basis: 5, downside: 10, base: 20, upside: 25 });
  assert.equal(result.requiredMultiple, null);
  assert.deepEqual(result.cases.map(({ change }) => change), [null, null, null]);
});

test('stock sensitivity rejects inverted multiples and invalid input sizes', () => {
  assert.equal(caseValuation({ basis: 5, downside: 25, base: 20, upside: 10 }), null);
  assert.equal(caseValuation({ basis: 0, downside: 10, base: 20, upside: 25 }), null);
  assert.equal(caseValuation({ basis: 1e12, downside: 10, base: 20, upside: 25 }), null);
});

test('fund calculator distinguishes spread, market premium and ongoing fee', () => {
  const result = fundTradingScenario({ bid: 99, ask: 101, nav: 98, amount: 10000 }, stockEvidence.VTI.expenseBps);
  assert.equal(result.mid, 100);
  assert.equal(result.spreadBps, 200);
  assert.equal(result.midPremium.toFixed(2), '2.04');
  assert.equal(result.annualFee, 3);
});

test('a crossed quote suppresses trading calculations but retains the valid holding fee', () => {
  assert.deepEqual(fundTradingScenario({ bid: 101, ask: 99, nav: 100, amount: 10000 }, 5), {
    mid: null, spreadBps: null, midPremium: null, annualFee: 5,
  });
});

test('a quote receipt only applies to the exact watch date and price', () => {
  const quote = { reference: '100', referenceDate: '2026-03-09' };
  assert.equal(referenceMatches(quote, { reference: '100.00', referenceDate: '2026-03-09' }), true);
  assert.equal(referenceMatches(quote, { ...quote, reference: '101.00' }), false);
  assert.equal(referenceMatches(quote, { ...quote, referenceDate: '2026-03-10' }), false);
  assert.equal(referenceMatches(quote, null), false);
});

test('evidence input rejects non-HTTPS, embedded credentials and invalid dates', () => {
  assert.equal(validEvidenceUrl('https://example.com/history?ticker=V#close'), true);
  assert.equal(validEvidenceUrl('https://example:secret@example.com'), false);
  assert.equal(validEvidenceUrl('http://example.com'), false);
  assert.equal(validEvidenceUrl('javascript:void(0)'), false);
  assert.equal(validObservationDate('2024-02-29'), true);
  assert.equal(validObservationDate('2026-02-29'), false);
});
