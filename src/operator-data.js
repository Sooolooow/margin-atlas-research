export const modelRates = [
  { name: 'Gemini 3 Flash Preview', input: 0.5, output: 3, source: 'https://blog.google/products-and-platforms/products/gemini/gemini-3-flash/' },
  { name: 'GPT-5.4', input: 2.5, output: 15, source: 'https://openai.com/index/introducing-gpt-5-4/' },
  { name: 'Claude Sonnet 4.6', input: 3, output: 15, source: 'https://www.anthropic.com/news/claude-sonnet-4-6' },
];

export const operatorModels = [
  {
    id: 'revision-desk', title: 'Bid & Revision Desk', customer: 'Specialty contractors and estimators',
    outcome: 'Compare authorized drawing revisions, surface changed scope and prepare an estimator’s evidence packet.',
    launch: [2500, 6800, 14000], launchLines: [['Prototype and evaluation', 3200], ['Data handling and agreements', 1500], ['Tools and onboarding', 850], ['Contingency', 1250]],
    price: 95, volume: 40, reviewMinutes: 12, overhead: 640,
    stages: ['Ingest authorized copies', 'Index sheet and revision IDs', 'Extract and check changes', 'Queue exceptions and draft packet'],
    gate: 'An estimator resolves conflicts and approves the final bid, dimensions, pricing and release.',
    experiment: 'Run 30 de-identified or authorized historical packets against a human-labeled list of controlling revisions. Seek three paid trials only after achieving complete recovery of labeled critical changes on the holdout.',
    stop: 'Pause on any missed controlling revision in the holdout or a median review time above 15 minutes per packet.',
    evidence: [{ title: 'GSA · P100 and project deliverables', url: 'https://www.gsa.gov/real-estate/design-and-construction/engineering-and-architecture/facilities-standards-p100-overview' }],
  },
  {
    id: 'payment-preflight', title: 'Payment Packet Preflight', customer: 'Subcontractor finance and project coordinators',
    outcome: 'Check a draft pay application against a customer’s requirements and flag missing exhibits or inconsistent totals.',
    launch: [1800, 4900, 10000], launchLines: [['Prototype and testing', 2250], ['Data handling and agreements', 1500], ['Tools and onboarding', 500], ['Contingency', 650]],
    price: 65, volume: 60, reviewMinutes: 8, overhead: 550,
    stages: ['Read checklist and draft packet', 'Run deterministic arithmetic checks', 'Identify missing material', 'Deliver internal exception list'],
    gate: 'An authorized person reviews waivers, certifications, exceptions and any final submission. Keep bank instructions, approvals and payments outside the workflow.',
    experiment: 'Replay 30 authorized or synthetic packets with embedded defects. Measure recall on critical requirements, false flags and reviewer minutes.',
    stop: 'Pause on a missed payment destination change or a missed required waiver in testing.',
    evidence: [{ title: 'California CSLB · Lien release forms', url: 'https://www.cslb.ca.gov/Consumers/Legal_Issues_For_Consumers/Mechanics_Lien/Conditional_And_Unconditional_Waiver_Release_Form.aspx' }],
  },
  {
    id: 'bid-intelligence', title: 'Public Bid Intelligence', customer: 'Regional suppliers in one tightly scoped trade',
    outcome: 'Turn dated public solicitation notices and addenda into a sourced, searchable opportunity feed.',
    launch: [1200, 3600, 8500], launchLines: [['Prototype and feed checks', 1900], ['Subscription and onboarding', 700], ['Terms and coverage verification', 450], ['Contingency', 550]],
    price: 59, volume: 55, reviewMinutes: 4, overhead: 470,
    stages: ['Capture official notices', 'Normalize agency and dates', 'De-duplicate and check addenda', 'Publish checked records to a private feed'],
    gate: 'An operator owns source permissions, change monitoring, subscriber disputes and ambiguous deadlines. A qualified bidder verifies the solicitation before acting.',
    experiment: 'Build one trade-and-region feed from two official portals. Replay 50 notices, independently verify closing dates, and test paid demand with five suppliers.',
    stop: 'Pause if final closing dates cannot be kept in sync or if fewer than two of five qualified prospects pay for ongoing access.',
    evidence: [{ title: 'California DGS · State contracting resources', url: 'https://www.dgs.ca.gov/PD-SB-DVBE-Resources' }, { title: 'SAM.gov · Contract opportunities', url: 'https://sam.gov/content/opportunities' }],
  },
  {
    id: 'catalog-monitor', title: 'Catalog Change Monitor', customer: 'Independent distributors and manufacturers',
    outcome: 'Detect changes across permitted supplier catalogs and produce a reviewable SKU diff with page evidence.',
    launch: [1600, 4200, 9800], launchLines: [['Connector and diff prototype', 2300], ['Usage rights and data setup', 850], ['Pilot onboarding', 500], ['Contingency', 550]],
    price: 175, volume: 22, reviewMinutes: 15, overhead: 530,
    stages: ['Import permitted source files', 'Match SKUs and version records', 'Validate fields and page evidence', 'Stage an audit-ready change list'],
    gate: 'The dealer approves price, terms and catalog changes. Pause ingestion when source permission or identity is unknown.',
    experiment: 'Replay three recent catalog revisions across 200 SKUs, measure false substitutions, and sell a limited monthly pilot.',
    stop: 'Pause on any undetected material price change in the holdout or material review time above the customer’s manual baseline.',
    evidence: [{ title: 'NIST · Generative AI risk management profile', url: 'https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence' }],
  },
  {
    id: 'credential-tracking', title: 'Vendor Document Renewal Desk', customer: 'Small property operators and contractors',
    outcome: 'Organize authorized vendor documents, extract stated expiration dates and flag missing records for the operator.',
    launch: [2000, 5500, 11500], launchLines: [['Prototype and date validation', 2700], ['Privacy and agreements', 1550], ['Pilot setup', 500], ['Contingency', 750]],
    price: 129, volume: 32, reviewMinutes: 10, overhead: 610,
    stages: ['Collect approved vendor documents', 'Extract named dates and IDs', 'Verify source and flag conflicts', 'Prepare internal renewal queue'],
    gate: 'The operator decides actual compliance, validates coverage with the responsible party, and owns third-party communications.',
    experiment: 'Replay 100 authorized records with date conflicts and amendments. Seek three paying operators and quantify real missed-renewal costs.',
    stop: 'Pause on any false assurance of coverage or if data access expires and cannot be reauthorized.',
    evidence: [{ title: 'NIST · Generative AI risk management profile', url: 'https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence' }],
  },
];

export function operatorEconomics({ volume, price, reviewMinutes, reviewerRate, overhead, inputTokens, outputTokens, runs }, rate) {
  const revenue = volume * price;
  const review = volume * reviewMinutes / 60 * reviewerRate;
  const inference = volume * runs * (inputTokens * rate.input + outputTokens * rate.output) / 1_000_000;
  const contribution = revenue - review - inference - overhead;
  return { revenue, review, inference, contribution };
}
