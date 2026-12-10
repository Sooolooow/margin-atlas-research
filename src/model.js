export const cutoff = '2026-03-10';
export const locations = {
  inland: { name: 'Inland Empire, CA', demand: 1, cost: 1, status: 'Baseline for Riverside and San Bernardino counties.' },
  coastal: { name: 'LA / Orange County, CA', demand: 1.13, cost: 1.2, status: 'Illustrative volume and cost adjustments. Validate each trade area and route.' },
  phoenix: { name: 'Phoenix Metro, AZ', demand: 0.86, cost: 0.91, status: 'Expansion scenario. Verify local demand, costs, licensing and Arizona tax separately.' },
};
export const weights = [30, 25, 15, 15, 15];
export const criteria = ['Demand', 'Operator fit', 'Capital efficiency', 'Speed to revenue', 'Risk resilience'];
export const samples = 2500;

export const compact = (value) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(value);
export const dollars = (value) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
export const displayDate = (value) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${value}T00:00:00Z`));

export function budgetTotals(opportunity) {
  return Object.fromEntries(['low', 'base', 'high'].map((key) => [key, opportunity.costs.reduce((total, line) => total + line[key], 0)]));
}

export function rank(opportunities, region, budget, riskWeight, updates = []) {
  const activeWeights = [...weights.slice(0, -1), riskWeight];
  const totalWeight = activeWeights.reduce((a, b) => a + b, 0);
  return opportunities.map((opportunity) => {
    const cash = budgetTotals(opportunity);
    const fits = cash.base <= budget;
    const locationRatings = [...opportunity.ratings[region]];
    for (const update of updates) {
      if (update.region === region && update.id === opportunity.id) locationRatings[update.criterion] = update.value;
    }
    const weighted = locationRatings.reduce((sum, value, index) => sum + value * activeWeights[index], 0) / totalWeight;
    return { ...opportunity, cash, fits, locationRatings, score: Math.round(weighted) };
  }).sort((a, b) => Number(b.fits) - Number(a.fits) || b.score - a.score || a.cash.base - b.cash.base || a.id.localeCompare(b.id));
}

export function assumptions(opportunity, region) {
  const location = locations[region];
  return {
    startup: opportunity.costs.filter((line) => !/reserve|working capital/i.test(line.label)).reduce((sum, line) => sum + line.base, 0),
    reserve: opportunity.costs.filter((line) => /reserve|working capital/i.test(line.label)).reduce((sum, line) => sum + line.base, 0),
    fixed: Math.round(opportunity.fixed * location.cost),
    price: opportunity.price,
    variable: Math.round(opportunity.variable * location.cost),
    demand: Math.round(opportunity.demand * location.demand),
    ramp: opportunity.ramp,
    collection: opportunity.category === 'Acquisition' ? 0 : 1,
    debt: 0,
    tax: 0,
    horizon: 12,
  };
}

export const modelFields = [
  { key: 'startup', label: 'Upfront launch spending', unit: '$', max: 10000000 },
  { key: 'reserve', label: 'Opening cash reserve', unit: '$', max: 10000000 },
  { key: 'price', label: 'Price per unit', unit: '$', max: 10000000 },
  { key: 'variable', label: 'Variable cost per unit', unit: '$', max: 10000000 },
  { key: 'fixed', label: 'Fixed costs per month', unit: '$', max: 10000000 },
  { key: 'demand', label: 'Mature units per month', unit: 'units', max: 1000000 },
  { key: 'ramp', label: 'Months to mature volume', unit: 'mo', min: 1, max: 36 },
  { key: 'collection', label: 'Collection lag', unit: 'mo', max: 6 },
  { key: 'debt', label: 'Monthly debt payment', unit: '$', max: 10000000 },
  { key: 'tax', label: 'Cash tax reserve on positive operating income', unit: '%', max: 70 },
  { key: 'horizon', label: 'Model horizon', unit: 'mo', min: 12, max: 60 },
];

export function project(input, shock = { demand: 1, price: 1, variable: 1, fixed: 1, startup: 1, lag: 0 }) {
  const initial = -input.startup * shock.startup;
  let cash = input.reserve + input.startup + initial;
  let cumulative = initial;
  let minimumCash = cash;
  let paybackMonth = null;
  let receipts = 0;
  const revenue = [];
  const values = [cumulative];
  const lag = Math.min(6, input.collection + shock.lag);
  for (let month = 1; month <= (input.horizon ?? 12); month += 1) {
    const units = input.demand * shock.demand * Math.min(1, month / input.ramp);
    const sales = units * input.price * shock.price;
    revenue.push(sales);
    const variableCost = units * input.variable * shock.variable;
    const overhead = input.fixed * shock.fixed;
    const reserve = Math.max(0, sales - variableCost - overhead) * input.tax / 100;
    const collected = revenue[month - lag - 1] ?? 0;
    receipts += collected;
    const flow = collected - variableCost - overhead - input.debt - reserve;
    cash += flow;
    cumulative += flow;
    minimumCash = Math.min(minimumCash, cash);
    values.push(cumulative);
    if (input.startup > 0 && receipts > 0 && paybackMonth === null && cumulative >= 0) paybackMonth = month;
  }
  return { values, cumulative, cash, minimumCash, paybackMonth, receipts, success: receipts > 0 && minimumCash >= 0 && cumulative >= 0 };
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function simulate(input, count = samples) {
  const random = seededRandom(260310);
  let successes = 0;
  let shortfalls = 0;
  const outcomes = [];
  for (let trial = 0; trial < count; trial += 1) {
    // Shared demand and pricing draw models a weak market hitting both together.
    const market = random();
    const outcome = project(input, {
      demand: 0.63 + 0.7 * market,
      price: 0.91 + 0.17 * (0.65 * market + 0.35 * random()),
      variable: 0.9 + 0.3 * random(),
      fixed: 0.91 + 0.27 * random(),
      startup: 0.9 + 0.28 * random(),
      lag: random() < 0.18 ? 1 : 0,
    });
    successes += Number(outcome.success);
    shortfalls += Number(outcome.minimumCash < 0);
    outcomes.push(outcome.cumulative);
  }
  outcomes.sort((a, b) => a - b);
  const quantile = (percentile) => outcomes[Math.floor((outcomes.length - 1) * percentile)];
  const scenarios = [
    { name: 'Downside', ...project(input, { demand: 0.7, price: 0.94, variable: 1.15, fixed: 1.12, startup: 1.12, lag: 1 }) },
    { name: 'Base', ...project(input) },
    { name: 'Upside', ...project(input, { demand: 1.24, price: 1.05, variable: 0.95, fixed: 1, startup: 0.95, lag: 0 }) },
  ];
  const unitContribution = input.price - input.variable;
  return { successes, rate: input.demand > 0 && input.price > 0 ? successes / count : null, shortfall: shortfalls / count, p10: quantile(0.1), p50: quantile(0.5), p90: quantile(0.9), scenarios,
    breakEvenUnits: unitContribution > 0 ? Math.ceil((input.fixed + input.debt / (1 - input.tax / 100)) / unitContribution) : null };
}
