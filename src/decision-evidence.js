export const sourceTypes = ['Official record', 'Specialist tool', 'Discovery lead'];

export const evidenceSources = [
  ['Business', 0, 'Census Business Builder', 'Set a local demand baseline by geography and industry.', 'https://www.census.gov/data/data-tools/cbb.html'],
  ['Business', 0, 'BLS QCEW', 'Check establishment, employment and wage data by county and industry.', 'https://www.bls.gov/cew/'],
  ['Business', 0, 'SBA planning guide', 'Build a startup cost list and test demand before committing to overhead.', 'https://www.sba.gov/counseling/plan-your-business/'],
  ['Business', 0, 'SAM.gov opportunities', 'Read buyer requirements, dates and terms on active federal opportunities.', 'https://sam.gov/opportunities'],
  ['Business', 0, 'USAspending', 'Check historical federal awards and incumbents. An award history does not establish an open bid.', 'https://www.usaspending.gov/'],
  ['Business', 1, 'BizBuySell 2025 year-end report', 'Use reported small-business transactions as acquisition context. Reconcile the specific seller’s cash flow independently.', 'https://www.bizbuysell.com/news/bizbuysell-2025-fourth-quarter-insight-report/'],
  ['Business', 2, 'Product Hunt workflow automation', 'Find competitors and marketing angles. Confirm willingness to pay in a real buyer conversation.', 'https://www.producthunt.com/categories/ai-workflow-automation/all'],
  ['Business', 2, 'G2 workflow directory', 'Map tools buyers already use. Verify reviews and vendor claims with a paid workflow test.', 'https://vendor.g2.com/categories/workflow-management'],
  ['Property', 0, 'HUD fair market rents', 'Use the published area rent benchmark to flag inputs for review. Use local lease evidence for actual deal rent.', 'https://www.huduser.gov/portal/datasets/fmr.html'],
  ['Property', 0, 'CFPB closing scam guidance', 'Independently confirm the settlement team and payment instructions before closing.', 'https://www.consumerfinance.gov/archive/blog/mortgage-closing-scams-how-protect-yourself-and-your-closing-funds/'],
  ['Property', 0, 'Fannie Mae multifamily fraud prevention', 'Review lender due-diligence guidance for verifying leases, rents, and multifamily loan documents.', 'https://multifamily.fanniemae.com/multifamily-mortgage-fraud-prevention'],
  ['Property', 0, 'California DRE license lookup', 'Look up California agents and brokers. Confirm title and ownership with the actual county and title provider.', 'https://www2.dre.ca.gov/publicasp/pplinfo.asp?start=1'],
  ['Property', 1, 'Redfin Data Center', 'Compare local sales, inventory and time on market. Check geographic coverage and methodology.', 'https://www.redfin.com/news/data-center/'],
  ['Property', 1, 'DealCheck', 'Cross-check BRRRR and rental ledgers. Line up purchase, financing, expenses and cash-out assumptions first.', 'https://dealcheck.io/features/'],
  ['Property', 2, 'BiggerPockets BRRRR guide', 'Find assumptions worth testing, then tie rent and costs to inspection, leases and current quotes.', 'https://www.biggerpockets.com/guides/brrrr-method'],
  ['Stocks', 0, 'SEC EDGAR filings', 'Verify disclosures, reporting period and the filing date before relying on a catalyst.', 'https://www.sec.gov/search-filings'],
  ['Stocks', 0, 'FINRA BrokerCheck', 'Look up broker registration and disclosed history. Verify contact information independently.', 'https://brokercheck.finra.org/'],
  ['Stocks', 0, 'SEC adviser lookup', 'Check investment advisers and firm disclosures before engaging them.', 'https://adviserinfo.sec.gov/'],
  ['Stocks', 1, 'TradingView watchlist alerts', 'Benchmark how a watchlist tracks market conditions. Check quote entitlement and delay.', 'https://www.tradingview.com/support/solutions/43000739708-watchlist-alerts-your-trading-edge/'],
  ['Stocks', 1, 'Koyfin alerts', 'Benchmark document and market alerts across a watchlist. Read the underlying filing for consequential decisions.', 'https://www.koyfin.com/features/alerts/'],
  ['Tax', 0, 'IRS business tax credits', 'Find federal credits and forms. Confirm the applicable law, year and taxpayer facts before counting cash savings.', 'https://www.irs.gov/businesses/small-businesses-self-employed/business-tax-credits'],
  ['Tax', 0, 'IRS promoter warning', 'Check the stated eligibility and document claims independently when someone markets a credit.', 'https://www.irs.gov/newsroom/employers-watch-out-for-employee-retention-credit-schemes'],
  ['Tax', 0, 'IRS report a preparer', 'Review the official complaint process for preparer misconduct.', 'https://www.irs.gov/help/report-fraud/tax-return-preparer-misconduct'],
  ['Tax', 0, 'California FTB Tax News', 'Review state administrative developments separately from the federal rules.', 'https://www.ftb.ca.gov/about-ftb/newsroom/tax-news/index.html'],
  ['Fraud', 0, 'FTC business opportunity checks', 'Read applicable disclosures and the evidence needed for seller earnings claims.', 'https://search.ftc.gov/business-guidance/resources/bogus-business-opportunities'],
  ['Fraud', 0, 'SEC investment warning signs', 'Check pressure, guarantees and unusual payment requests against regulator guidance.', 'https://www.investor.gov/media/136/download'],
  ['Fraud', 0, 'FBI business email compromise', 'Check payment change requests independently. Use the official routes if funds were sent.', 'https://www.fbi.gov/how-we-can-help-you/common-frauds-and-scams/business-email-compromise'],
  ['Fraud', 0, 'FTC ReportFraud', 'Find the federal consumer fraud reporting route.', 'https://reportfraud.ftc.gov/'],
  ['Fraud', 0, 'FBI IC3', 'Find the federal internet-crime reporting route.', 'https://www.ic3.gov/'],
  ['Fraud', 0, 'FBI alert on social stock clubs', 'Evaluate unverified stock groups and messaging-app pitches against the July 2025 FBI alert.', 'https://www.ic3.gov/PSA/2025/PSA250703'],
].map(([topic, type, name, purpose, url]) => ({ topic, type: sourceTypes[type], name, purpose, url }));

export const discoveryChannels = [
  ['Google', 'https://www.google.com/search', 'q'],
  ['Bing', 'https://www.bing.com/search', 'q'],
  ['Brave Search', 'https://search.brave.com/search', 'q'],
  ['DuckDuckGo', 'https://duckduckgo.com/', 'q'],
  ['Reddit', 'https://www.reddit.com/search/', 'q'],
  ['YouTube', 'https://www.youtube.com/results', 'search_query'],
  ['LinkedIn', 'https://www.linkedin.com/search/results/content/', 'keywords'],
  ['X', 'https://x.com/search', 'q'],
  ['TikTok', 'https://www.tiktok.com/search', 'q'],
];

export function discoveryLinks(value) {
  const query = String(value ?? '').trim().slice(0, 180);
  if (!query) return [];
  return discoveryChannels.map(([name, endpoint, key]) => {
    const url = new URL(endpoint);
    url.searchParams.set(key, query);
    return { name, url: url.href };
  });
}

export const riskChecks = [
  { id: 'wire', area: 'Property', critical: true, title: 'Payment details changed or cannot be confirmed', next: 'Pause the transfer. Call the settlement provider on an independently obtained number and confirm recipient details with the bank.', source: 'CFPB closing scam guidance' },
  { id: 'sender', area: 'Property', critical: true, title: 'Sender, beneficiary or escrow contact does not match', next: 'Confirm the payee and authority with your title or escrow officer using an existing trusted contact.', source: 'FBI business email compromise' },
  { id: 'rent', area: 'Property', critical: false, title: 'Lease, deposits and reported rents do not reconcile', next: 'Match leases, tenant ledgers, deposits and trailing statements for the same periods. Exclude unverified income from the base case.', source: 'Fannie Mae multifamily fraud prevention' },
  { id: 'invest', area: 'Stocks', critical: true, title: 'Guaranteed returns or pressure to transfer today', next: 'Pause the transfer. Confirm the issuer, professional and custodian using independent official records.', source: 'SEC investment warning signs' },
  { id: 'register', area: 'Stocks', critical: true, title: 'Named professional or firm cannot be matched independently', next: 'Look up the person and firm and call using the number from the official registration or the firm’s known website.', source: 'FINRA BrokerCheck' },
  { id: 'revenue', area: 'Business', critical: false, title: 'Earnings, margins or “fully automated” income lack proof', next: 'Request written claims, representative buyer outcomes and cost disclosures. Independently validate the relevant revenue and labor.', source: 'FTC business opportunity checks' },
  { id: 'upfront', area: 'Business', critical: true, title: 'Seller requires a rushed or unusual advance payment', next: 'Pause payment. Verify the contract, company identity, payment recipient and written refund terms independently.', source: 'FTC business opportunity checks' },
  { id: 'credit', area: 'Tax', critical: true, title: 'Promoter says everyone qualifies, or asks you to sign incomplete documents', next: 'Pause signing. Ask an independent tax professional to review the year, statutory eligibility, supporting documents and fee structure.', source: 'IRS promoter warning' },
];

export function assessRisk(answers, scope = 'All') {
  const checks = riskChecks.filter((check) => scope === 'All' || check.area === scope);
  const matches = checks.filter((check) => answers[check.id] === 'flag');
  const reviewed = checks.filter((check) => answers[check.id] === 'checked' || answers[check.id] === 'flag').length;
  const level = matches.some((check) => check.critical) ? 'pause'
    : matches.length ? 'review' : reviewed === checks.length ? 'reviewed' : 'incomplete';
  return { matches, reviewed, level, remaining: checks.length - reviewed, total: checks.length };
}

export const pilotFields = [
  ['price', 'Price per sale', 1500, true],
  ['cost', 'Delivery cost per sale', 650, true],
  ['acquisition', 'Acquisition cost per sale', 200, true],
  ['setup', 'One-time launch cost', 2500, true],
  ['overhead', 'Monthly fixed cost', 500, true],
  ['signed', 'Orders paid or expected to pay in month one', 0, false],
];

export function screenPilot(input) {
  const values = pilotFields.map(([key]) => {
    const value = input[key];
    return value === '' || value == null ? NaN : Number(value);
  });
  if (values.some((value) => !Number.isFinite(value) || value < 0 || value > 1e9)) return null;
  const [price, cost, acquisition, setup, overhead, signed] = values;
  if (!price || !Number.isInteger(signed)) return null;
  const cents = (value) => Math.round(value * 100);
  if (cents(price) === 0) return null;
  const contributionCents = cents(price) - cents(cost) - cents(acquisition);
  const fixedCents = cents(setup) + cents(overhead);
  const required = contributionCents > 0 ? Math.ceil(fixedCents / contributionCents) : null;
  const contribution = contributionCents / 100;
  const firstMonthCost = fixedCents / 100;
  const expectedNet = signed * contribution - firstMonthCost;
  return { contribution, required, expectedNet, firstMonthCost, margin: contribution / price,
    stage: required === null ? 'Rework the economics' : signed === 0 ? 'Test paid demand'
      : signed < required ? 'Close the funding gap' : 'Verify timing and scale conservatively' };
}
