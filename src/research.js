export const treasury = {
  date: '2026-03-10', threeMonth: 3.71, sixMonth: 3.68, oneYear: 3.56, tenYear: 4.15,
  source: 'https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?field_tdr_date_value=202603&type=daily_treasury_yield_curve',
};

export const signals = [
  { title: 'Near-term oil price pressure', date: '2026-03-10', value: '>$95/bbl', summary: 'The EIA forecast Brent above $95 per barrel over the next two months under stated disruption assumptions. Requote field travel and freight, and check the impact on contribution per job.', source: 'https://www.eia.gov/pressroom/releases/press584.php', publisher: 'Energy Information Administration forecast' },
  { title: 'U.S. hiring slowed', date: '2026-03-06', value: '−92,000', summary: 'February nonfarm payrolls fell in the initial release. Stress-test buying cycles and collections before using the base case.', source: 'https://www.bls.gov/news.release/archives/empsit_03062026.htm', publisher: 'Bureau of Labor Statistics' },
  { title: 'U.S. consumer inflation', date: '2026-02-13', value: '2.4%', summary: 'January CPI rose 2.4% year over year. Compare actual stainless, wage and freight quotes before drawing input-cost conclusions.', source: 'https://www.bls.gov/news.release/archives/cpi_02132026.htm', publisher: 'Bureau of Labor Statistics' },
  { title: 'Federal funds target range', date: '2026-01-28', value: '3.50–3.75%', summary: 'The Fed held its policy rate. Compare actual lender terms and stress-test debt service at two percentage points above the quote.', source: 'https://www.federalreserve.gov/newsevents/pressreleases/monetary20260128a.htm', publisher: 'Federal Reserve' },
  { title: 'Industrial space in the Inland Empire', date: '2026-01-12', value: '$1.04/sf', summary: 'Colliers reported Q4 2025 average asking rent per month, triple net, and 7.6% vacancy. Use separate tenant improvement, utility, ventilation, and small-unit quotes.', source: 'https://www.colliers.com/en/research/los-angeles/inland-empire-industrial-research-report-2025-q4', publisher: 'Colliers' },
];

export const benchmarks = [
  { title: 'U.S. employer establishments', period: '1994–2022 cohort summary', values: ['49.2% at 5 years', '33.9% at 10 years'], source: 'https://advocacy.sba.gov/wp-content/uploads/2026/02/FINAL_FAQsAboutSmallBusiness_2026_012826.pdf#page=3' },
  { title: 'U.S. manufacturing establishments', period: '2013 opening cohort', values: ['82.6% at 1 year', '57.7% at 5 years', '43.6% at 10 years'], source: 'https://www.bls.gov/opub/ted/2024/34-7-percent-of-business-establishments-born-in-2013-were-still-operating-in-2023.htm' },
  { title: 'U.S. construction establishments', period: '2013 opening cohort', values: ['76.0% at 1 year', '53.9% at 5 years', '40.1% at 10 years'], source: 'https://www.bls.gov/opub/ted/2024/34-7-percent-of-business-establishments-born-in-2013-were-still-operating-in-2023.htm' },
];

const ideas = [
  { title: 'Price a paid retrofit pilot', detail: 'Define one scope, get stainless and labor quotes, and set a deposit that covers materials.', tab: 'Opportunities' },
  { title: 'Stress-test collection terms', detail: 'Run 30-day and 60-day payment cases and compare the opening cash reserve required.', tab: 'Scenario lab' },
  { title: 'Screen the next equipment purchase', detail: 'Compare federal depreciation and California manufacturing sales-tax treatment before signing.', tab: 'Tax playbook' },
  { title: 'Build a repeat-service offer', detail: 'Write a scope, response promise, service exclusions and contribution target for a multi-location buyer.', tab: 'Opportunities' },
  { title: 'Compare the reserve options', detail: 'Match your next cash need with Treasury bill maturities or insured deposits.', tab: 'Capital' },
  { title: 'Test the customer concentration', detail: 'Model the cash shortfall if the largest buyer delays payment and the next two jobs slip.', tab: 'Scenario lab' },
  { title: 'Review the evidence backlog', detail: 'Replace the assumption that would change the decision with one dated quote or actual expense.', tab: 'Research desk' },
];

export function dailyIdeas(date) {
  const days = Math.round((Date.parse(date) - Date.parse('2026-03-10')) / 86400000);
  const index = ((days * 3 % ideas.length) + ideas.length) % ideas.length;
  return [ideas[index], ideas[(index + 1) % ideas.length], ideas[(index + 2) % ideas.length]];
}
