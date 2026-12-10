const edgar = (path) => `https://www.sec.gov/Archives/edgar/data/${path}`;
const disclosure = (label, date, url) => ({ label, date, url });
const filing = (label, date, path) => disclosure(label, date, edgar(path));

// Comparison figures come from the linked two-period disclosures. Dates refer to
// publication or filing, while the security's observation carries the period end.
export const stockEvidence = {
  MSFT: {
    documents: [
      filing('SEC Form 10-Q', '2026-01-28', '789019/000119312526027207/msft-20251231.htm'),
      disclosure('Fiscal Q2 results', '2026-01-28', 'https://www.microsoft.com/en-us/Investor/earnings/FY-2026-Q2/press-release-webcast'),
    ],
    metric: { label: 'GAAP operating margin', unit: 'pp', prior: 45.5, recent: 47.1, periods: ['FY2025 Q2', 'FY2026 Q2'], context: 'Operating income divided by revenue for comparable quarters. Investment gains sit below operating income.' },
    monitor: 'Compare Azure constant-currency growth with infrastructure depreciation, cash equipment additions and finance leases in the next quarterly release.',
    rethink: 'Revisit the cloud return case if Azure growth slows while both infrastructure commitments and depreciation accelerate.',
  },
  GOOGL: {
    documents: [
      filing('SEC Form 10-K', '2026-02-05', '1652044/000165204426000018/goog-20251231.htm'),
      filing('Fiscal year results, Exhibit 99.1', '2026-02-04', '1652044/000165204426000012/googexhibit991q42025.htm'),
    ],
    metric: { label: 'GAAP operating margin', unit: 'pp', prior: 32.1, recent: 32, periods: ['FY2024', 'FY2025'], context: 'Consolidated operating income divided by revenue, rounded to one decimal. The issuer reports both years as 32% to the nearest whole percent.' },
    monitor: 'Read Google Services and Cloud segment margins alongside Search growth, traffic acquisition costs, and the disclosed $175B–$185B 2026 capex outlook.',
    rethink: 'Revisit the cash return case if search monetization softens while the capital program rises and Cloud margin growth decelerates.',
  },
  NVDA: {
    documents: [
      filing('SEC Form 10-K', '2026-02-25', '1045810/000104581026000021/nvda-20260125.htm'),
      disclosure('Fiscal year results', '2026-02-25', 'https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-fourth-quarter-and-fiscal-2026/'),
    ],
    metric: { label: 'GAAP operating margin', unit: 'pp', prior: 62.4, recent: 60.4, periods: ['FY2025', 'FY2026'], context: 'Operating income divided by revenue. Both years use GAAP and full-year consolidated results.' },
    monitor: 'Record Data Center growth, current and prior gross margin, geographic restrictions and direct customer concentration after the next platform update.',
    rethink: 'Reduce confidence in sustained peak earnings if Data Center shipments slow and gross margin falls alongside higher customer concentration.',
  },
  AMZN: {
    documents: [
      filing('SEC Form 10-K', '2026-02-06', '1018724/000101872426000004/amzn-20251231.htm'),
      disclosure('Fiscal year results', '2026-02-05', 'https://ir.aboutamazon.com/news-release/news-release-details/2026/Amazon-com-Announces-Fourth-Quarter-Results/'),
    ],
    metric: { label: 'Company-defined free cash flow', unit: 'usd-b', prior: 38.219, recent: 11.194, periods: ['FY2024', 'FY2025'], context: 'Non-GAAP operating cash flow less property and equipment purchases net of asset-sale proceeds and incentives.' },
    monitor: 'Reconcile the next AWS growth and operating margin disclosures with group cash capex, finance leases and free cash flow.',
    rethink: 'Revisit the return on capital case if capex rises faster than AWS cash earnings and operating cash flow fails to offset the increase.',
  },
  META: {
    documents: [
      filing('SEC Form 10-K', '2026-01-29', '1326801/000162828026003942/meta-20251231.htm'),
      disclosure('Fiscal year results and capex outlook', '2026-01-28', 'https://investor.atmeta.com/investor-news/press-release-details/2026/Meta-Reports-Fourth-Quarter-and-Full-Year-2025-Results/'),
    ],
    metric: { label: 'GAAP operating margin', unit: 'pp', prior: 42, recent: 41, periods: ['FY2024', 'FY2025'], context: 'Issuer-rounded margin for the full year across Family of Apps and Reality Labs.' },
    monitor: 'Track ad impressions and average price per ad against infrastructure capex including finance lease principal and Reality Labs operating losses.',
    rethink: 'Revisit the AI reinvestment case if both pricing and ad volumes slow while cash spending and non-core losses remain high.',
  },
  COST: {
    documents: [
      disclosure('Fiscal Q2 issuer results', '2026-03-05', 'https://investor.costco.com/news/news-details/2026/Costco-Wholesale-Corporation-Reports-Second-Quarter-and-Year-to-Date-Operating-Results-for-Fiscal-2026-and-February-Sales-Results/default.aspx'),
    ],
    metric: { label: 'GAAP operating margin', unit: 'pp', prior: 3.6, recent: 3.7, periods: ['FY2025 Q2', 'FY2026 Q2'], context: 'Comparable 12-week results. Operating income divided by total revenue, which includes membership fees.' },
    monitor: 'Check comparable sales excluding fuel and exchange rates, then compare member fee growth, renewal, traffic and operating margin.',
    rethink: 'Question a premium growth multiple if adjusted same-store sales soften while fee growth and renewal stop absorbing operating-cost pressure.',
  },
  JPM: {
    documents: [
      filing('SEC Form 10-K', '2026-02-13', '19617/000162828026008131/jpm-20251231.htm'),
      disclosure('Fiscal year results', '2026-01-13', 'https://www.jpmorganchase.com/content/dam/jpmc/jpmorgan-chase-and-co/investor-relations/documents/quarterly-earnings/2025/4th-quarter/d868c7ef-1670-465d-ba75-c2b36ddbcc6b.pdf'),
    ],
    metric: { label: 'Return on tangible common equity', unit: 'pp', prior: 22, recent: 20, periods: ['FY2024', 'FY2025'], context: 'Company-defined non-GAAP net income applicable to common equity divided by average tangible common equity.' },
    monitor: 'Compare consumer net charge-offs and the credit loss allowance with deposit costs, CET1 and normalized return on tangible common equity.',
    rethink: 'Lower normalized bank returns in the scenario if credit costs outpace fee growth and the capital buffer falls from the supported base.',
  },
  CAT: {
    documents: [
      filing('SEC Form 10-K', '2026-02-13', '18230/000001823026000008/cat-20251231.htm'),
      disclosure('Fiscal year results', '2026-01-29', 'https://investors.caterpillar.com/news/news-details/2026/Caterpillar-Reports-Fourth-Quarter-and-Full-Year-2025-Results/default.aspx'),
    ],
    metric: { label: 'GAAP operating profit margin', unit: 'pp', prior: 20.2, recent: 16.5, periods: ['FY2024', 'FY2025'], context: 'Reported operating profit as a percentage of sales and revenues, including operating restructuring charges.' },
    monitor: 'Track volume against price realization and dealer inventories. Verify power-generation demand and finance subsidiary credit trends separately.',
    rethink: 'Stress mid-cycle margins and used equipment values if backlog rises while current operating margins and dealer sell-through fall.',
  },
  V: {
    documents: [
      filing('SEC Form 10-Q', '2026-01-30', '1403161/000140316126000045/v-20251231.htm'),
      filing('Fiscal Q1 results, Exhibit 99.1', '2026-01-29', '1403161/000140316126000044/q12026earningsrelease.htm'),
    ],
    metric: { label: 'GAAP operating margin', unit: 'pp', prior: 65.6, recent: 61.8, periods: ['FY2025 Q1', 'FY2026 Q1'], context: 'GAAP operating income divided by net revenue. Check client incentives and unusual legal expenses when comparing normalized margins.' },
    monitor: 'Compare processed transactions and cross-border volume with net revenue and client incentives in the next payment metrics release.',
    rethink: 'Test persistent margin erosion if payment volumes rise while net monetization falls and the increase in costs extends beyond discrete items.',
  },
  LLY: {
    documents: [
      filing('SEC Form 10-K', '2026-02-12', '59478/000005947826000013/lly-20251231.htm'),
      disclosure('Fiscal year results and product updates', '2026-02-04', 'https://investor.lilly.com/news-releases/news-release-details/lilly-reports-fourth-quarter-2025-financial-results-and-provides'),
    ],
    metric: { label: 'GAAP revenue', unit: 'usd-b', prior: 45.043, recent: 65.179, periods: ['FY2024', 'FY2025'], context: 'Consolidated revenue. A revenue comparison shows scale and growth, while the profit case also needs price, volume and cost assumptions.' },
    monitor: 'Verify volume and realized price for Mounjaro and Zepbound alongside payer access, manufacturing capacity and dated trial or regulatory results.',
    rethink: 'Stress product sales if net pricing falls despite unit growth. Update pipeline assumptions only after checking the actual published result.',
  },
  XOM: {
    documents: [
      filing('SEC Form 10-K', '2026-02-18', '34088/000003408826000045/xom-20251231.htm'),
      disclosure('Fiscal year results', '2026-01-30', 'https://corporate.exxonmobil.com/news/news-releases/2026/0130-exxonmobil-announces-2025-results'),
    ],
    metric: { label: 'GAAP operating cash flow', unit: 'usd-b', prior: 55.022, recent: 51.970, periods: ['FY2024', 'FY2025'], context: 'Consolidated net cash provided by operating activities, before acquisitions, cash capital spending and distributions.' },
    monitor: 'Separate price and margin changes from production volume and startup milestones. Reconcile dividends to cash after maintenance and project spending.',
    rethink: 'Revisit distribution coverage if recurring cash after maintenance fails to cover dividends under a credible lower commodity price case.',
  },
  PG: {
    documents: [
      filing('SEC Form 10-Q', '2026-01-23', '80424/000008042426000011/pg-20251231.htm'),
    ],
    metric: { label: 'GAAP operating margin', unit: 'pp', prior: 26.2, recent: 24.2, periods: ['FY2025 Q2', 'FY2026 Q2'], context: 'Operating income divided by net sales. Review restructuring alongside gross margin and selling expense changes.' },
    monitor: 'Check organic sales volume, price and mix, and reconcile restructuring expenses to the reported change in operating margin.',
    rethink: 'Revisit the pricing-power assumption if volume and market share weaken while higher costs continue to shrink the operating margin.',
  },
  VTI: {
    documents: [
      filing('ETF summary prospectus', '2025-04-29', '36405/000168386325004087/f41666d1.htm'),
    ],
    index: 'CRSP US Total Market Index',
    expenseBps: 3,
    monitor: 'Compare holdings overlap and top-ten weight with existing U.S. equity exposure. Confirm the ETF share class and newest expense table.',
    rethink: 'Review the fund role if a small number of underlying positions duplicate existing stock positions or dominate the intended exposure.',
  },
  VXUS: {
    documents: [
      filing('ETF summary prospectus', '2026-02-27', '736054/000119312526077510/f44038d1.htm'),
    ],
    index: 'FTSE Global All Cap ex US Index',
    expenseBps: 5,
    monitor: 'Verify regional weights, emerging-market allocation, exchange spread and tracking difference with like-for-like currencies.',
    rethink: 'Review how much geographic diversification remains after subtracting country exposure already held through other funds.',
  },
  QQQM: {
    documents: [
      filing('ETF summary prospectus', '2025-12-19', '1378872/000119312525325643/d54028d497k.htm'),
    ],
    index: 'Nasdaq-100 Index',
    expenseBps: 15,
    monitor: 'Measure look-through exposure to the largest nonfinancial Nasdaq names after index rebalancing. Compare it with VTI or direct positions.',
    rethink: 'Revisit the intended tilt if concentrated holdings would exceed your public-equity concentration assumption.',
  },
  XLI: {
    documents: [
      filing('ETF summary prospectus', '2026-01-31', '1064641/000119312526031728/d51277d497k.htm'),
    ],
    index: 'Industrial Select Sector Index',
    expenseBps: 8,
    monitor: 'Check heavy equipment, aerospace and transport weights at index updates. Compare market exposure with income already tied to industrial demand.',
    rethink: 'Revisit the size of the sector tilt if a slowdown in the same industry would hit both operating income and the equity position.',
  },
};

export function caseValuation(numbers, referencePrice) {
  const { basis, downside, base, upside } = numbers;
  if (![basis, downside, base, upside].every((number) => Number.isFinite(number) && number > 0) ||
    basis > 10000000 || upside > 1000 || downside > base || base > upside) return null;
  const withReference = Number.isFinite(referencePrice) && referencePrice > 0;
  return {
    requiredMultiple: withReference ? referencePrice / basis : null,
    cases: [downside, base, upside].map((multiple) => ({
      price: basis * multiple,
      change: withReference ? (basis * multiple / referencePrice - 1) * 100 : null,
    })),
  };
}

export function fundTradingScenario({ bid, ask, nav, amount }, expenseBps) {
  const validQuote = [bid, ask, nav].every((number) => Number.isFinite(number) && number > 0 && number <= 10000000) && bid <= ask;
  const mid = validQuote ? (bid + ask) / 2 : null;
  return {
    mid,
    spreadBps: mid === null ? null : (ask - bid) / mid * 10000,
    midPremium: mid === null ? null : (mid / nav - 1) * 100,
    annualFee: Number.isFinite(amount) && amount > 0 && amount <= 100000000 ? amount * expenseBps / 10000 : null,
  };
}

export function validEvidenceUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch { return false; }
}

export function validObservationDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function referenceMatches(record, watch) {
  return Boolean(record && watch?.reference && watch?.referenceDate &&
    Number(watch.reference) > 0 && validObservationDate(watch.referenceDate) &&
    Number(record.reference) === Number(watch.reference) && record.referenceDate === watch.referenceDate);
}
