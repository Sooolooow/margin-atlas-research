export const realEstateCutoff = '2026-03-10';

const common = {
  contingencyPct: 15,
  purchaseFeesPct: 2.6,
  bridgeLtv: 65,
  bridgeRate: 9.5,
  bridgePoints: 1.5,
  bridgeExitFee: 0,
  bridgeTerm: 15,
  monthsHeld: 9,
  carryingCosts: 700,
  appraisalValue: 670000,
  maxLtv: 70,
  minimumCoverage: 1.20,
  qualifyingRentPct: 100,
  refinanceRate: 7.75,
  amortizationYears: 30,
  refinanceFeesPct: 2,
  refinanceFixedFees: 3200,
  loanLimit: 0,
  vacancyPct: 7,
  managementPct: 8,
  maintenancePct: 6,
  otherIncome: 0,
  hoaMonthly: 0,
  specialAssessment: 0,
  mortgageCosts: 0,
  reserveMonths: 6,
  cashTarget: 3000,
  availableCash: 250000,
};

export const propertyPresets = {
  duplex: {
    title: 'Duplex · two tenant units',
    description: 'Screen both units as rentals. An owner-occupied duplex requires its own lender, rent and expense assumptions.',
    checks: [
      'Verify that both units are lawful. Obtain leases, separate meter costs, and records of any security deposits to be transferred.',
      'Model vacancy by unit when lease dates or rents differ. An empty unit can take roughly half the rent offline in an equally rented duplex.',
      'Verify any claimed owner-occupancy exception under actual conditions and local rules before assuming rent increases.',
    ],
    input: {
      ...common, units: 2, purchase: 535000, rehab: 50000, grossRent: 4800, annualTax: 7950, annualInsurance: 2400, annualOtherExpenses: 1450,
      annualReplacementReserve: 3000, coverageBasis: 'net-cash-flow',
    },
  },
  detached: {
    title: 'Detached long-term rental',
    description: 'A one-unit rental has full rent exposure during turnover. Include owner-paid yard, pest and maintenance costs where applicable.',
    checks: [
      'Validate comparable leased homes, transfer tax, reassessed property taxes, insurance availability, and a separate vacancy-and-turnover allowance.',
      'Price roof, HVAC, sewer, water heater and other scheduled replacements before accepting an as-repaired appraisal.',
      'Screen state and local rental requirements and any written notice needed for an applicable exemption.',
    ],
    input: {
      ...common, units: 1, purchase: 420000, rehab: 40000, appraisalValue: 515000, grossRent: 2850, annualTax: 6100,
      annualInsurance: 2100, annualOtherExpenses: 1550, annualReplacementReserve: 2700, monthsHeld: 8, maxLtv: 75,
      qualifyingRentPct: 95, coverageBasis: 'rent-pitia',
    },
  },
  condo: {
    title: 'Condo · HOA and assessment',
    description: 'Carry recurring HOA dues separately from a one-time assessment. A lender’s review of the project can control the exit.',
    checks: [
      'Obtain HOA budget, reserve study, master insurance, inspection reports, assessments, material litigation, and minutes.',
      'Check rental limits, waiting lists, minimum lease terms, owner occupancy and project-finance eligibility with the HOA and lender.',
      'Separate future assessment cash from recurring dues. Check property-level rebuild coverage and master policy deductibles.',
    ],
    input: {
      ...common, units: 1, purchase: 315000, rehab: 23000, appraisalValue: 380000, grossRent: 2475, hoaMonthly: 415, specialAssessment: 12000,
      annualTax: 4500, annualInsurance: 1350, annualOtherExpenses: 550, annualReplacementReserve: 1450, bridgeLtv: 60,
      refinanceRate: 7.9, maxLtv: 70, qualifyingRentPct: 90, coverageBasis: 'rent-pitia',
    },
  },
  sixUnit: {
    title: 'Six-unit multifamily',
    description: 'A 5+ unit property typically uses commercial multifamily underwriting. Verify stabilized net cash flow, legal occupancy, and debt terms.',
    checks: [
      'Reconcile the rent roll, current leases, collected rent, trailing 12-month operations, operating statements and rent restrictions.',
      'Confirm legal unit count, safety inspection requirements, utilities, third-party diligence, replacement reserves, management costs and lender stabilization.',
      'Read the actual loan term, balloon, recourse, extensions and prepayment terms. Amortization can run longer than the term.',
    ],
    input: {
      ...common, units: 6, purchase: 975000, rehab: 95000, appraisalValue: 1255000, grossRent: 11700, otherIncome: 300,
      annualTax: 13400, annualInsurance: 6600, annualOtherExpenses: 11700, annualReplacementReserve: 4800, monthsHeld: 12,
      bridgeLtv: 60, bridgeTerm: 18, bridgeRate: 10, bridgePoints: 2, carryingCosts: 2100, refinanceRate: 7.25,
      maxLtv: 75, minimumCoverage: 1.25, refinanceFixedFees: 8500, managementPct: 7.5, maintenancePct: 5.5,
      vacancyPct: 7.5, availableCash: 475000, coverageBasis: 'net-cash-flow',
    },
  },
};

export const realEstateSources = [
  {
    title: 'Freddie Mac national mortgage benchmark',
    date: 'March 5, 2026 edition observation',
    note: 'The national survey 30-year average was 6.00%. Use an actual investor, bridge or commercial quote for the deal. The national benchmark is context for that comparison.',
    url: 'https://freddiemac.gcs-web.com/news-releases/news-release-details/mortgage-rates-hold-steady-8',
  },
  {
    title: 'Fannie Mae single-family eligibility matrix',
    date: 'December 10, 2025',
    note: 'The Desktop Underwriter standard investment-property cash-out matrix includes up to 75% LTV for 1 unit and 70% for 2–4 units. Borrower, transaction and property eligibility and lender overlays still apply.',
    url: 'https://singlefamily.fanniemae.com/media/44981/display#page=2',
  },
  {
    title: 'Fannie Mae cash-out refinance guide',
    date: 'December 10, 2025',
    note: 'Generally requires at least six months on title and at least 12 months for an existing first-lien mortgage being paid off, subject to exceptions. The delayed-financing exception has separate requirements and basis limits.',
    url: 'https://selling-guide.fanniemae.com/sel/b2-1.3-03/cash-out-refinance-transactions',
  },
  {
    title: 'Fannie Mae multifamily small mortgage guidance',
    date: '2023 program update and term sheet',
    note: 'The term sheet describes qualifying stabilized 5+ unit properties and offers 80% maximum LTV and 1.25× minimum DSCR subject to program, market and lender terms. Verify underwriting adjustments and property eligibility.',
    url: 'https://multifamily.fanniemae.com/financing-options/small-loans/small-mortgage-loan-program-term-sheet',
  },
  {
    title: 'Fannie Mae multifamily net cash flow guidance',
    date: 'February 2025 guide update',
    note: 'Lenders adjust rent, occupancy and operating expense evidence. Underwritten net cash flow accounts for applicable replacement reserves and the refinance calculation can use a lender rate floor.',
    url: 'https://mfguide.fanniemae.com/system/files/02-10-25-01-04-53-PM/Underwritten%20Net%20Cash%20Flow%20%28Redline%29.pdf',
  },
  {
    title: 'Fannie Mae condo project eligibility announcement',
    date: 'July 5, 2023',
    note: 'Critical repairs and special assessments can affect project eligibility. Ask the lender to review the specific project and check the current version of applicable program requirements.',
    url: 'https://singlefamily.fanniemae.com/media/36376/display#page=1',
  },
  {
    title: 'California State Board of Equalization ownership change guidance',
    date: 'California change-in-ownership rules',
    note: 'A purchase can trigger reassessment. Obtain a forward property tax and supplemental tax estimate from the applicable county and include any district charges.',
    url: 'https://www.boe.ca.gov/proptaxes/faqs/changeinownership.htm/',
  },
  {
    title: 'California Department of Justice tenant guidance',
    date: 'August 2025 notice',
    note: 'Confirm state and local rent stabilization, just-cause, notice and exemption rules. Use existing leases and legally attainable rents in the cash-flow model.',
    url: 'https://oag.ca.gov/system/files/media/local-rent-laws-eng.pdf',
  },
  {
    title: 'IRS Publication 527, residential rental property',
    date: '2024 edition',
    note: 'Discusses residential rental activities, repair versus capital treatment, refinancing interest allocation and depreciation. Trace proceeds to actual use and confirm the tax year and transaction-specific treatment.',
    url: 'https://www.irs.gov/pub/irs-prior/p527--2024.pdf',
  },
];

const field = (key, label, max, step = 1, min = 0) => ({ key, label, min, max, step });

export const realEstateFields = [
  {
    title: 'Purchase, rehab and holding',
    fields: [
      field('units', 'Residential units', 100, 1, 1), field('purchase', 'Purchase price ($)', 1e8), field('rehab', 'Rehab estimate ($)', 1e8),
      field('contingencyPct', 'Rehab contingency (%)', 100, 0.1), field('purchaseFeesPct', 'Purchase closing fees (% of price)', 25, 0.1),
      field('specialAssessment', 'Upfront HOA assessment ($)', 1e7), field('monthsHeld', 'Months from purchase to refi', 60),
      field('carryingCosts', 'Monthly non-debt holding costs ($)', 1e6), field('bridgeLtv', 'Acquisition loan (% of price)', 100, 0.1),
      field('bridgeRate', 'Acquisition annual rate (%)', 30, 0.01), field('bridgePoints', 'Acquisition points (% of loan)', 25, 0.1),
      field('bridgeExitFee', 'Bridge payoff / prepayment fees ($)', 1e7), field('bridgeTerm', 'Acquisition loan maturity (months)', 60, 1, 1),
    ],
  },
  {
    title: 'Stabilized rent and property costs',
    fields: [
      field('grossRent', 'Monthly scheduled rent, all units ($)', 1e7), field('otherIncome', 'Monthly collected other income ($)', 1e7),
      field('vacancyPct', 'Rent vacancy and credit loss (%)', 100, 0.1), field('annualTax', 'Annual reassessed property tax ($)', 1e7),
      field('annualInsurance', 'Annual property insurance ($)', 1e7), field('hoaMonthly', 'Monthly HOA dues ($)', 1e6),
      field('annualOtherExpenses', 'Annual utilities and other operating costs ($)', 1e7),
      field('managementPct', 'Management (% of collected income)', 50, 0.1), field('maintenancePct', 'Repairs (% of collected rent)', 50, 0.1),
      field('annualReplacementReserve', 'Annual capital replacement reserve ($)', 1e7), field('reserveMonths', 'Cash reserve months at refi', 24),
    ],
  },
  {
    title: 'Permanent financing and income goal',
    fields: [
      field('appraisalValue', 'Stabilized appraised value ($)', 1e8), field('maxLtv', 'Maximum refi LTV (%)', 100, 0.1),
      field('minimumCoverage', 'Required coverage ratio (×)', 5, 0.01, 0.5),
      field('refinanceRate', 'Refi annual rate (%)', 30, 0.01), field('amortizationYears', 'Refi amortization (years)', 40, 1, 1),
      field('refinanceFeesPct', 'Refi fees (% of loan)', 25, 0.1), field('refinanceFixedFees', 'Refi fixed closing costs ($)', 1e7),
      field('mortgageCosts', 'Monthly additional mortgage costs ($)', 1e6), field('loanLimit', 'Additional lender loan cap ($, 0 = none)', 1e8),
      field('cashTarget', 'Target monthly residual cash ($)', 1e7), field('availableCash', 'Available project cash ($)', 1e8),
    ],
  },
];

export const qualifyingRentField = field('qualifyingRentPct', 'Qualifying rent (% of scheduled rent)', 100, 0.1);

const numericFields = [...realEstateFields.flatMap(({ fields }) => fields), qualifyingRentField];

function normalized(raw) {
  const values = numericFields.map(({ key, min, max }) => {
    const value = Number(raw[key]);
    return [key, Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min];
  });
  const result = Object.fromEntries(values);
  for (const key of ['units', 'monthsHeld', 'bridgeTerm', 'amortizationYears', 'reserveMonths']) result[key] = Math.trunc(result[key]);
  return { ...result, coverageBasis: raw.coverageBasis === 'rent-pitia' ? 'rent-pitia' : 'net-cash-flow' };
}

export function amortizingPayment(principal, annualRate, years) {
  const monthlyRate = annualRate / 1200;
  const payments = years * 12;
  return monthlyRate === 0 ? principal / payments : principal * monthlyRate / -Math.expm1(-payments * Math.log1p(monthlyRate));
}

export function underwriteRental(raw) {
  const input = normalized(raw);
  const purchaseFees = input.purchase * input.purchaseFeesPct / 100;
  const rehabContingency = input.rehab * input.contingencyPct / 100;
  const acquisitionLoan = input.purchase * input.bridgeLtv / 100;
  const bridgeOrigination = acquisitionLoan * input.bridgePoints / 100;
  const bridgeInterest = acquisitionLoan * input.bridgeRate / 1200 * input.monthsHeld;
  const carry = input.carryingCosts * input.monthsHeld;
  const bridgeExitFee = acquisitionLoan > 0 ? input.bridgeExitFee : 0;
  const payoff = acquisitionLoan + bridgeExitFee;
  const allIn = input.purchase + purchaseFees + input.rehab + rehabContingency + input.specialAssessment + bridgeOrigination + bridgeInterest + carry;
  const preRefiCash = allIn - acquisitionLoan;

  const collectedRent = input.grossRent * (1 - input.vacancyPct / 100);
  const effectiveIncome = collectedRent + input.otherIncome;
  const management = effectiveIncome * input.managementPct / 100;
  const maintenance = collectedRent * input.maintenancePct / 100;
  const propertyPitia = (input.annualTax + input.annualInsurance) / 12 + input.hoaMonthly;
  const fixedOperatingCosts = propertyPitia + input.annualOtherExpenses / 12;
  const operatingCosts = fixedOperatingCosts + management + maintenance;
  const annualNoi = (effectiveIncome - operatingCosts) * 12;
  const replacementReserve = input.annualReplacementReserve / 12;
  const annualNetCashFlow = annualNoi - input.annualReplacementReserve;

  const byRent = input.coverageBasis === 'rent-pitia';
  const coverageIncome = byRent ? input.grossRent * input.qualifyingRentPct / 100 : annualNetCashFlow / 12;
  const nonPrincipalExpenses = input.mortgageCosts + (byRent ? propertyPitia : 0);
  const maxPayment = Math.max(0, coverageIncome / input.minimumCoverage - nonPrincipalExpenses);
  const paymentFactor = amortizingPayment(1, input.refinanceRate, input.amortizationYears);
  const ltvCap = input.appraisalValue * input.maxLtv / 100;
  const coverageCap = maxPayment / paymentFactor;
  const caps = [{ name: 'LTV', amount: ltvCap }, { name: 'Coverage ratio', amount: coverageCap }];
  if (input.loanLimit > 0) caps.push({ name: 'Lender cap', amount: input.loanLimit });
  const binding = caps.reduce((lowest, candidate) => candidate.amount < lowest.amount ? candidate : lowest);
  const refinanceLoan = binding.amount;
  const hasRefinance = refinanceLoan > 0;
  const refiFees = hasRefinance ? refinanceLoan * input.refinanceFeesPct / 100 + input.refinanceFixedFees : 0;
  const netProceeds = refinanceLoan - payoff - refiFees;
  const payment = refinanceLoan * paymentFactor;
  const monthlyFinancingCosts = hasRefinance ? input.mortgageCosts : 0;
  const coverageDenominator = payment + monthlyFinancingCosts + (byRent ? propertyPitia : 0);
  const refiCoverage = hasRefinance && coverageDenominator > 0 ? coverageIncome / coverageDenominator : null;

  const residual = annualNetCashFlow / 12 - payment - monthlyFinancingCosts;
  const liquidityReserve = (operatingCosts + replacementReserve + payment + monthlyFinancingCosts) * input.reserveMonths;
  const cashLeft = preRefiCash - netProceeds + liquidityReserve;
  const peakCash = Math.max(preRefiCash, cashLeft);
  const cashGap = Math.max(0, peakCash - input.availableCash);
  const cashOnCash = cashLeft > 0 ? residual * 12 / cashLeft : null;
  const capRate = input.appraisalValue > 0 ? annualNoi / input.appraisalValue : null;
  const rentalContribution = 1 - (input.managementPct + input.maintenancePct) / 100;
  const incomeNeeded = fixedOperatingCosts + replacementReserve + payment + monthlyFinancingCosts - input.otherIncome * (1 - input.managementPct / 100);
  const breakEvenFactor = rentalContribution * (1 - input.vacancyPct / 100);
  const breakEvenRent = breakEvenFactor > 0 ? Math.max(0, incomeNeeded / breakEvenFactor) : incomeNeeded <= 0 ? 0 : null;
  const repeatDeals = input.cashTarget === 0 ? 0 : residual > 0 ? Math.ceil(input.cashTarget / residual) : null;

  return {
    input, purchaseFees, rehabContingency, acquisitionLoan, bridgeOrigination, bridgeInterest, carry, payoff, allIn, preRefiCash,
    collectedRent, effectiveIncome, propertyPitia, management, maintenance, operatingCosts, annualNoi, annualNetCashFlow,
    replacementReserve, ltvCap, coverageCap, binding: binding.name, refinanceLoan, hasRefinance, refiFees, netProceeds, payment,
    refiCoverage, monthlyFinancingCosts, residual, liquidityReserve, cashLeft, peakCash, cashGap, cashOnCash, capRate, breakEvenRent,
    repeatDeals, targetUnits: repeatDeals === null ? null : repeatDeals * input.units,
    baselineCashOutlay: input.purchase - acquisitionLoan + purchaseFees + bridgeOrigination + input.specialAssessment,
    bridgeTimingRisk: acquisitionLoan > 0 && input.monthsHeld >= input.bridgeTerm,
  };
}

export function stressRental(raw) {
  const input = normalized(raw);
  return [
    { name: 'Entered assumptions', case: underwriteRental(input) },
    { name: 'Rents down 10%', case: underwriteRental({ ...input, grossRent: input.grossRent * 0.9 }) },
    { name: 'Vacancy +5 pp and insurance up 20%', case: underwriteRental({ ...input, vacancyPct: input.vacancyPct + 5, annualInsurance: input.annualInsurance * 1.2 }) },
    { name: 'Refinance rate +1.50 pp', case: underwriteRental({ ...input, refinanceRate: input.refinanceRate + 1.5 }) },
    { name: 'Appraisal down 10%', case: underwriteRental({ ...input, appraisalValue: input.appraisalValue * 0.9 }) },
    { name: 'Rehab up 25% and exit three months later', case: underwriteRental({ ...input, rehab: input.rehab * 1.25, monthsHeld: input.monthsHeld + 3 }) },
    { name: 'Combined downside', case: underwriteRental({
      ...input, grossRent: input.grossRent * 0.9, vacancyPct: input.vacancyPct + 5, annualInsurance: input.annualInsurance * 1.2,
      refinanceRate: input.refinanceRate + 1.5, appraisalValue: input.appraisalValue * 0.9,
      rehab: input.rehab * 1.25, monthsHeld: input.monthsHeld + 3,
    }) },
  ];
}
