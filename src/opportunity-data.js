const inlandFoodSales = {
  title: "U.S. Census · 2022 accommodation and food services sales in Riverside County",
  url: "https://www.census.gov/quickfacts/fact/table/riversidecountycalifornia/VET605223",
};

const sanBernardinoFoodSales = {
  title: "U.S. Census · 2022 accommodation and food services sales in San Bernardino County",
  url: "https://www.census.gov/quickfacts/fact/table/sanbernardinocountycalifornia/POP010220",
};

const coastalFoodSales = {
  title: "U.S. Census · 2022 accommodation and food services sales in Orange County",
  url: "https://www.census.gov/quickfacts/fact/table/orangecountycalifornia/RHI125224",
};

const population = {
  title: "U.S. Census · Vintage 2024 population estimates for major counties and metros",
  url: "https://www.census.gov/newsroom/press-releases/2025/population-estimates-counties-metro-micro.html",
};

const restaurantOutlook = {
  title: "National Restaurant Association · February 2026 industry outlook",
  url: "https://restaurant.org/research-and-media/research/research-reports/state-of-the-industry",
};

const californiaLicensing = {
  title: "California CSLB · C-43 sheet metal contractor classification",
  url: "https://www2.cslb.ca.gov/About_Us/Library/Licensing_Classifications/Licensing_Classifications_Detail.aspx?Class=C43",
};

const arizonaLicensing = {
  title: "Arizona ROC · Commercial C-45 sheet metal scope",
  url: "https://roc.az.gov/license-classifications",
};

const arizonaTax = {
  title: "Arizona DOR · Contracting and transaction privilege tax",
  url: "https://azdor.gov/transaction-privilege-tax/contracting-guidelines",
};

const energyOutlook = {
  title: "U.S. EIA · March 10, 2026 energy outlook",
  url: "https://www.eia.gov/pressroom/releases/press584.php",
};

const industrialRent = {
  title: "Colliers · Q4 2025 Inland Empire asking rent and vacancy",
  url: "https://www.colliers.com/en/research/los-angeles/inland-empire-industrial-research-report-2025-q4",
};

const foodEquipment = {
  title: "NSF · Commercial food equipment standards and scope",
  url: "https://www.nsf.org/nsf-standards/standards-portfolio/food-equipment-standards",
};

const sbaModel = {
  title: "SBA · Break-even methodology",
  url: "https://bec.www.sba.gov/",
};

const sbaFinancing = {
  title: "SBA · 7(a) eligible uses, ownership changes and eligibility",
  url: "https://www.sba.gov/loans/7a-loans/",
};

const treasuryCurve = {
  title: "U.S. Treasury · March 2026 daily yield curve",
  url: "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?field_tdr_date_value=202603&type=daily_treasury_yield_curve",
};

// Ratings are editable analyst priors. Axis order is demand, operator fit,
// capital efficiency, speed to revenue and risk resilience. Higher is favorable.
// Price, costs and demand are examples for scenario planning.
export const opportunities = [
  {
    id: "stainless-service",
    title: "Commercial stainless repair route",
    caption: "Field repairs and inspections for multi-site operators.",
    category: "Business",
    summary: "Offer scheduled stainless repairs and documented inspections to multi-location restaurant and facility teams. An Inland Empire pilot assumes access to existing shop capacity, tools and a vehicle. A new vehicle, extra shop space or expanded licensing can materially change the budget.",
    unit: "service jobs",
    costs: [
      { label: "Tools and vehicle readiness", low: 3000, base: 5500, high: 9000, note: "Portable welding, finishing, PPE, extraction and vehicle setup. Existing vehicle assumed." },
      { label: "Insurance and compliance", low: 2000, base: 3500, high: 5000, note: "Illustrative premiums, endorsements, license review and safety training. Obtain firm quotes for hot work." },
      { label: "Stock and consumables", low: 1000, base: 2500, high: 4000, note: "Frequently used stainless stock, abrasives and basic supplies." },
      { label: "Dispatch and sales setup", low: 1000, base: 2000, high: 3000, note: "Scheduling, intake, simple estimating and a tightly scoped sales pilot." },
      { label: "Working capital reserve", low: 5000, base: 10000, high: 17000, note: "Covers labor, collections lag and the cost of callbacks. Match the reserve to actual payment terms." },
    ],
    fixed: 3600,
    price: 650,
    variable: 325,
    demand: 23,
    ramp: 5,
    fundsMonths: 0,
    ratings: {
      inland: [83, 96, 88, 89, 70],
      coastal: [91, 77, 72, 75, 62],
      phoenix: [79, 43, 67, 50, 48],
    },
    evidence: [inlandFoodSales, sanBernardinoFoodSales, coastalFoodSales, population, restaurantOutlook, californiaLicensing, arizonaLicensing, arizonaTax, energyOutlook],
    gates: [
      "Confirm license classification, local permits, insurance and client site rules for each scope. California C-43 covers some kitchen sheet metal work. Gas, plumbing, electrical or fire-system scope may require separate authorization.",
      "Before expanding capacity, target three paid jobs from independent buyers and record fully loaded labor, travel, materials, callbacks, collection days and margin.",
      "For Phoenix, confirm when Arizona C-45 or another license applies, how the actual scope is treated for transaction privilege tax, and a local dispatch or subcontract arrangement before quoting on-site work.",
    ],
    growth: [
      "Start with one drive-time radius and fixed-scope service tickets, then test a multi-location rate card and documented response windows.",
      "Measure loaded crew utilization, same-day completion, contribution margin and callback rate before adding a second route.",
      "Use approved case studies and track repeat buying and days to collect by account so a large buyer cannot quietly absorb working capital.",
    ],
  },
  {
    id: "stainless-products",
    title: "Standardized stainless replacement parts",
    caption: "Repeatable trays, splash guards and replacement assemblies.",
    category: "Business",
    summary: "Sell repeatable drip trays, splash guards and non-powered replacement assemblies through local dealers or facilities teams. The launch budget assumes existing shop access and outsourced cutting or bending where economical. Applications and specifications vary by buyer and health jurisdiction.",
    unit: "product orders",
    costs: [
      { label: "Prototypes and fixtures", low: 4000, base: 7500, high: 12000, note: "Three initial part families, prototypes, jigs and inspection fixtures." },
      { label: "Inventory and outside processing", low: 6000, base: 11000, high: 18000, note: "Initial stainless stock, outsourced laser or bend time and replacement pieces." },
      { label: "Packaging and compliance", low: 3000, base: 5000, high: 9000, note: "Packing trials and initial standards or authority review. Full certification can cost extra." },
      { label: "Catalog and dealer setup", low: 2000, base: 3500, high: 6000, note: "Part photos, fit notes, order intake and account setup." },
      { label: "Freight and warranty reserve", low: 7000, base: 12000, high: 20000, note: "First-run freight, receivables, potential rework and warranty cash needs." },
    ],
    fixed: 6000,
    price: 950,
    variable: 550,
    demand: 30,
    ramp: 8,
    fundsMonths: 0,
    ratings: {
      inland: [76, 94, 75, 64, 65],
      coastal: [86, 86, 71, 68, 62],
      phoenix: [74, 69, 77, 65, 59],
    },
    evidence: [inlandFoodSales, coastalFoodSales, population, restaurantOutlook, foodEquipment, industrialRent, energyOutlook],
    gates: [
      "Confirm drawing authority, dimensions and compatibility before manufacture. Start from approved specifications and respect any customer intellectual-property restrictions.",
      "Confirm health-jurisdiction acceptance and relevant NSF/ANSI scope where applicable. Establish seller-permit, resale, shipping and product liability requirements before taking orders.",
      "Secure paid samples or purchase orders before holding stock. Validate freight, packaging damage, sellable yield and actual lead time.",
    ],
    growth: [
      "Start with the three highest-repeat parts, standardize fixtures and maintain revision-controlled bills of materials.",
      "Track contribution by part, labor minutes, yield and reorder rate. Add distributor pricing only when it preserves contribution after freight and warranty.",
      "Expand into Phoenix through shipping or a dealer first. Model a local shop only after volume and zoning support it.",
    ],
  },
  {
    id: "institutional-retrofits",
    title: "Institutional kitchen retrofit packages",
    caption: "Measured replacements for campuses and public facilities.",
    category: "Business",
    summary: "Package measured stainless replacements for schools, campuses, care providers and public facilities. Start as a scoped supplier or subcontractor using authorized source drawings and current field measurements. The model uses order-sized packages and assumes existing fab capacity.",
    unit: "retrofit packages",
    costs: [
      { label: "Qualification and contracting", low: 2000, base: 3500, high: 6000, note: "Solicitation review, insurance, registrations and bid-document setup." },
      { label: "Samples and estimating", low: 3000, base: 5000, high: 8000, note: "Samples, takeoff time and fabrication trial work." },
      { label: "Bid and site prep", low: 1000, base: 2000, high: 4000, note: "Bid platform time, travel and permissible site surveys." },
      { label: "Fulfillment reserve", low: 4000, base: 9000, high: 17000, note: "Material deposits, bonding premiums if needed, payment lag and retention allowances." },
    ],
    fixed: 4500,
    price: 7500,
    variable: 5250,
    demand: 4,
    ramp: 9,
    fundsMonths: 0,
    ratings: {
      inland: [72, 86, 71, 48, 56],
      coastal: [86, 82, 62, 50, 52],
      phoenix: [73, 49, 62, 35, 43],
    },
    evidence: [
      { title: "California DGS · Cal eProcure and state solicitations", url: "https://www.dgs.ca.gov/en/PD/Resources/Page-Content/Procurement-Division-Resources-List-Folder/Cal-eProcure-Portal-to-Access-Bid-Opportunities" },
      { title: "California DIR · Public works contractor obligations", url: "https://www.dir.ca.gov/Public-Works/PublicWorks.html" },
      californiaLicensing, foodEquipment, sbaFinancing,
    ],
    gates: [
      "Find solicitations and past awards with matching scope. Portal access provides pipeline research. Check each deadline, jurisdiction and buyer terms independently.",
      "Verify licensing, scope ownership, registration, prevailing wage, certified payroll, bonding and insurance requirements when applicable to the contract.",
      "Stress collections, retainage, change-order exposure and field measurement risk. Obtain controlling drawings and written fabrication release before production.",
    ],
    growth: [
      "Build recurring bid packages by scope and use a bid/no-bid checklist for margin, schedule, qualification and measurement risk.",
      "Use historical awards and contractor relationships to target similar projects, maintaining an auditable pipeline from opportunity to collection.",
      "Negotiate deposits or milestone terms where allowed and verify receivables financing costs before accepting work beyond cash capacity.",
    ],
  },
  {
    id: "trade-workflow-software",
    title: "Trade estimating and closeout software",
    caption: "Paid quoting and closeout tools for specialty contractors.",
    category: "Business",
    summary: "Validate a paid estimating, revision-tracking and closeout workflow for independent specialty contractors. Begin with human-assisted delivery using authorized or synthetic documents. The base model treats each subscription account as one monthly unit and excludes setup fees.",
    unit: "active client accounts",
    costs: [
      { label: "Customer discovery and demos", low: 1000, base: 2000, high: 3000, note: "Interviews, mockups, and controlled trial materials." },
      { label: "Implementation and onboarding", low: 3000, base: 10000, high: 22000, note: "Founder-led concierge prototype to a small secure paid beta." },
      { label: "Privacy, security and legal", low: 1000, base: 3000, high: 5000, note: "Scope IP rights, customer terms, backups and security review." },
      { label: "Hosting and support setup", low: 1000, base: 2500, high: 5000, note: "Initial infrastructure, monitoring, help desk and onboarding tools." },
      { label: "Operating reserve", low: 2000, base: 5500, high: 10000, note: "Customer support, refunds and first billing-cycle delays." },
    ],
    fixed: 4000,
    price: 600,
    variable: 200,
    demand: 21,
    ramp: 8,
    fundsMonths: 0,
    ratings: {
      inland: [58, 85, 79, 54, 46],
      coastal: [72, 80, 71, 54, 47],
      phoenix: [67, 78, 79, 53, 46],
    },
    evidence: [
      { title: "SBA · Direct market research and competitive analysis", url: "https://www.sba.gov/counseling/plan-your-business/" },
      { title: "BLS · Establishment survival by industry and cohort", url: "https://www.bls.gov/bdm/bdmage.htm" },
      sbaModel,
    ],
    gates: [
      "Find three independent paying pilots and measure time saved and renewal intent before committing to a broad build. Published sector data does not establish demand for this product.",
      "Use contractual authority and entity-separated storage before uploading customer plans or cost records. Require human review of source version, dimensions and quote values.",
      "Track support time, customer acquisition cost, refund rate and gross margin at realistic market labor rates.",
    ],
    growth: [
      "Start with one measurable problem, such as identifying drawing revisions that change takeoff or documenting an approved closeout.",
      "Standardize onboarding, measure time-to-first-value and validate that customers stay after the hands-on pilot ends.",
      "Add integrations only after buyers show willingness to pay and connector data permissions can be scoped per customer.",
    ],
  },
  {
    id: "service-route-acquisition",
    title: "Acquire a commercial service route",
    caption: "Buy an established maintenance operation with a customer base.",
    category: "Acquisition",
    summary: "Screen a small commercial kitchen or industrial maintenance operator. BizBuySell reported a national 2025 service-business sale median of $340,000 and average cash-flow multiple of 2.52× among reported transactions. The model is illustrative, with total uses at close and operating cash flow before debt and tax.",
    unit: "service jobs",
    costs: [
      { label: "Purchase price", low: 250000, base: 340000, high: 550000, note: "Illustrative enterprise value range. Base is the national service-business median reported by BizBuySell." },
      { label: "Diligence and closing", low: 15000, base: 25000, high: 40000, note: "Financial diligence, attorney, lender and closing fees. Fee mix varies with terms." },
      { label: "Working capital reserve", low: 25000, base: 40000, high: 60000, note: "Receivables lag, seasonal payroll, inventory and client retention risk." },
      { label: "Fleet and transition allowance", low: 15000, base: 27000, high: 50000, note: "Catch-up maintenance, fleet inspection, staff retention and transition support." },
    ],
    fixed: 15000,
    price: 750,
    variable: 375,
    demand: 65,
    ramp: 3,
    fundsMonths: 0,
    ratings: {
      inland: [68, 71, 29, 33, 39],
      coastal: [83, 65, 24, 36, 36],
      phoenix: [72, 52, 29, 29, 35],
    },
    evidence: [
      { title: "BizBuySell · 2025 reported sales and cash-flow multiples", url: "https://www.bizbuysell.com/news/bizbuysell-2025-fourth-quarter-insight-report/" },
      sbaFinancing, restaurantOutlook, population,
    ],
    gates: [
      "Reconcile three years of tax returns, bank deposits, payroll, route records, expenses and claimed adjustments. Price in a market-rate owner replacement and recurring capital expenditure.",
      "Verify customer concentration, transferable contracts, employee retention, title and liens, permits, licensing and historical claims. Require actual financing terms and model personal guarantees.",
      "Stress-test cash flow after debt service, a lost key client, collection delays and fleet failure. Any loss of required transferability holds the transaction.",
    ],
    growth: [
      "Track retained contracts, technician productivity and customer churn before introducing cross-selling or territory expansion.",
      "Retain field leadership through transition and document dispatch, inventory, warranty exposure and collections.",
      "Prioritize integration efforts that improve cash conversion. Compare monthly actuals to the underwriting case and update capital needs.",
    ],
  },
];

export const investmentOptions = [
  {
    title: "Short-dated U.S. Treasuries",
    entry: "$100 TreasuryDirect minimum per bill",
    horizon: "Match maturities to 1–12 month cash needs",
    risk: "Low credit risk, with rate and liquidity trade-offs",
    items: [
      "The March 10, 2026 Treasury curve was 3.71% at 3 months, 3.68% at 6 months and 3.56% at 1 year. These annualized reference rates are distinct from executable auction prices and subsequent reinvestment rates.",
      "Treasury bill interest is federally taxable and exempt from state and local income tax. Selling before maturity can change proceeds.",
      "Illustrative comparison on $10,000 at 3.71% annualized and 24% federal marginal tax is about $282 after federal tax over a year at an unchanged rate. Actual bill tenor, purchase price and reinvestment determine proceeds.",
    ],
    evidence: [
      treasuryCurve,
      { title: "TreasuryDirect · Minimum purchase, timelines and taxes", url: "https://www.treasurydirect.gov/marketable-securities/treasury-bills/" },
    ],
  },
  {
    title: "Insured savings and bank CDs",
    entry: "Institution-specific minimums. Compare live APYs before funding.",
    horizon: "Daily access through short-term maturities",
    risk: "Coverage limits, withdrawal penalties and changing APY",
    items: [
      "Use the relevant ownership category. FDIC's standard cap is $250,000 per depositor, per insured bank, per ownership category. Combine balances held under the same category at that bank for the coverage check.",
      "Compare net yields after federal and state tax, monthly fees, transfer delays, CD penalties and any early withdrawal restrictions. Keep obligations due soon in readily available funds.",
      "As an illustration, a 4.00% APY on $10,000 yields $400 before tax if held at that APY for a full year. The actual quote and term are required for ranking.",
    ],
    evidence: [
      { title: "FDIC · Deposit Insurance FAQ and estimator", url: "https://edie.fdic.gov/fdic_info_calculator.html" },
    ],
  },
  {
    title: "Diversified low-cost index fund exposure",
    entry: "One share or a broker-dependent fractional minimum",
    horizon: "Long-term capital, typically 5–10+ years",
    risk: "Market drawdowns, allocation risk and tracking costs",
    items: [
      "Compare broad U.S. and international stock exposure, bond maturity and credit risk, and asset allocation in light of time horizon and drawdown tolerance.",
      "Compare each prospectus expense ratio, funds' diversification, spread and trading fees, along with account-specific tax drag. At a 0.10% expense ratio, $10,000 implies about $10 of annual fund operating cost at an unchanged balance.",
      "Stress a large drawdown and a period of flat real returns. Keep the time horizon separate from payroll, tax reserves and near-term investments in the operating business.",
    ],
    evidence: [
      { title: "SEC Investor.gov · Asset allocation and diversification", url: "https://www.investor.gov/introduction-investing/getting-started/asset-allocation" },
      { title: "SEC Investor.gov · Index funds and costs", url: "https://www.investor.gov/introduction-investing/investing-basics/glossary/index-fund" },
    ],
  },
  {
    title: "Small industrial property",
    entry: "Example $1M purchase with $200K–$350K assumed buyer equity, plus due diligence, closing and reserve",
    horizon: "Multi-year hold with slow exit",
    risk: "Illiquidity, leverage, vacancy and capital repairs",
    items: [
      "For an owner-user, compare purchase carrying costs after financing and reserves against renting a similarly usable site. Q4 2025 Colliers Inland Empire industrial asking rent was $1.04 per square foot monthly NNN. Cushman & Wakefield reported $1.10 across a different inventory universe. Obtain actual small-shop comparables.",
      "Budget lender appraisal, legal and title, Phase I environmental diligence, zoning and power verification, retrofit and vacancy reserves. For a $1M example, a $250K assumed down payment, $20K closing and diligence, and $40K post-close reserve total $310K before material upgrades.",
      "Model cash flow after vacancy, maintenance capex, property taxes, insurance and debt service. Obtain binding terms and compare an exit downside before relying on a headline cap rate.",
    ],
    evidence: [industrialRent, sbaFinancing],
  },
];
