import assert from 'node:assert/strict';
import test from 'node:test';
import { amortizingPayment, propertyPresets, stressRental, underwriteRental } from '../src/real-estate.js';

const closeTo = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.00001, `${actual} differs from ${expected}`);

const handCase = {
  ...propertyPresets.duplex.input,
  purchase: 100000, rehab: 10000, contingencyPct: 10, purchaseFeesPct: 2, specialAssessment: 1000,
  bridgeLtv: 60, bridgeRate: 12, bridgePoints: 2, bridgeExitFee: 500, monthsHeld: 6, carryingCosts: 450,
  appraisalValue: 140000, maxLtv: 70, minimumCoverage: 1.25, refinanceRate: 0, amortizationYears: 10,
  refinanceFeesPct: 2, refinanceFixedFees: 1000, loanLimit: 0, grossRent: 2000, otherIncome: 100,
  vacancyPct: 10, managementPct: 10, maintenancePct: 5, annualTax: 1200, annualInsurance: 1200,
  annualOtherExpenses: 600, hoaMonthly: 50, annualReplacementReserve: 1200, mortgageCosts: 0, reserveMonths: 3,
  cashTarget: 1000, availableCash: 50000,
};

test('amortization is correct at zero and nonzero interest', () => {
  closeTo(amortizingPayment(120000, 0, 10), 1000);
  closeTo(amortizingPayment(100000, 6, 30), 599.5505251527569);
});

test('BRRRR ledger matches an independently calculated example', () => {
  const result = underwriteRental(handCase);
  assert.equal(result.binding, 'LTV');
  closeTo(result.acquisitionLoan, 60000);
  closeTo(result.bridgeInterest, 3600);
  closeTo(result.allIn, 121500);
  closeTo(result.preRefiCash, 61500);
  closeTo(result.refinanceLoan, 98000);
  closeTo(result.netProceeds, 34540);
  closeTo(result.annualNoi, 15840);
  closeTo(result.annualNetCashFlow, 14640);
  closeTo(result.residual, 403.3333333333333);
  closeTo(result.liquidityReserve, 4490);
  closeTo(result.cashLeft, 31450);
  closeTo(result.peakCash, 61500);
  closeTo(result.cashGap, 11500);
  assert.equal(result.repeatDeals, 3);
  assert.equal(result.targetUnits, 6);
});

test('low rent and high fixed expenses can make coverage bind or remove refinance capacity', () => {
  const result = underwriteRental({ ...handCase, grossRent: 1700 });
  assert.equal(result.binding, 'Coverage ratio');
  closeTo(result.refiCoverage, 1.25);
  assert.ok(result.refinanceLoan < result.ltvCap);
  const blocked = underwriteRental({ ...handCase, grossRent: 0, otherIncome: 0 });
  assert.equal(blocked.refinanceLoan, 0);
  assert.equal(blocked.refiFees, 0);
  assert.equal(blocked.netProceeds, -60500);
  assert.equal(blocked.repeatDeals, null);
});

test('qualifying rent/PITIA includes taxes, insurance, HOA and recurring mortgage costs', () => {
  const result = underwriteRental({
    ...handCase, coverageBasis: 'rent-pitia', qualifyingRentPct: 90, grossRent: 1000, minimumCoverage: 1.2, mortgageCosts: 50,
  });
  assert.equal(result.binding, 'Coverage ratio');
  closeTo(result.propertyPitia, 250);
  closeTo(result.coverageCap, 54000);
  closeTo(result.payment, 450);
  closeTo(result.refiCoverage, 1.2);
  assert.equal(result.peakCash, result.cashLeft);
  assert.ok(result.netProceeds < 0);
});

test('a third-party loan cap and an acquisition maturity beyond the modeled timeline are distinct gates', () => {
  const result = underwriteRental({ ...handCase, loanLimit: 25000, bridgeTerm: 6 });
  assert.equal(result.refinanceLoan, 25000);
  assert.equal(result.binding, 'Lender cap');
  assert.equal(result.bridgeTimingRisk, true);
  assert.equal(underwriteRental({ ...handCase, bridgeLtv: 0, bridgeTerm: 6 }).bridgeTimingRisk, false);
});

test('stress cases rerun valuation, cost and coverage and expose a possible liquidity gap', () => {
  const cases = stressRental(propertyPresets.sixUnit.input);
  const base = cases[0].case;
  const downside = cases.at(-1).case;
  assert.equal(cases.length, 7);
  assert.ok(downside.preRefiCash > base.preRefiCash);
  assert.ok(downside.refinanceLoan < base.refinanceLoan);
  assert.ok(downside.peakCash > base.peakCash);
  assert.ok(Object.values(propertyPresets).every(({ input }) => Number.isFinite(underwriteRental(input).residual)));
});
