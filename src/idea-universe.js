const cutoff = '2026-03-10';

const evidence = {
  census: {
    title: 'Census · 2023 County and ZIP Code Business Patterns',
    url: 'https://data.census.gov/table/CBP2023.CB2300CBP',
    kind: 'Market context',
  },
  sba: {
    title: 'SBA · Market research, startup costs, and buying a business',
    url: 'https://www.sba.gov/counseling/plan-your-business/',
    kind: 'Operating guidance',
  },
  metro: {
    title: 'Census · Vintage 2024 estimates for U.S. counties and metros',
    url: 'https://www.census.gov/newsroom/press-releases/2025/population-estimates-counties-metro-micro.html',
    kind: 'Market context',
  },
  restaurant: {
    title: 'Restaurant Association · February 2026 industry outlook',
    url: 'https://restaurant.org/research-and-media/research/research-reports/state-of-the-industry',
    kind: 'Market context',
  },
  cslb: {
    title: 'California CSLB · Contractor license classifications',
    url: 'https://www.cslb.ca.gov/About_Us/Library/Licensing_Classifications/',
    kind: 'Regulatory reference',
  },
  arizona: {
    title: 'Arizona ROC · Commercial contractor classifications',
    url: 'https://roc.az.gov/license-classifications',
    kind: 'Regulatory reference',
  },
  osha: {
    title: 'OSHA · Recommended Practices for Safety and Health Programs',
    url: 'https://www.osha.gov/safety-management/',
    kind: 'Operating guidance',
  },
  nist: {
    title: 'NIST · Generative AI risk management profile',
    url: 'https://doi.org/10.6028/NIST.AI.600-1',
    kind: 'Operating guidance',
  },
  wcag: {
    title: 'W3C · Web Content Accessibility Guidelines 2.2',
    url: 'https://www.w3.org/TR/WCAG22/',
    kind: 'Technical standard',
  },
  epa: {
    title: 'EPA WaterSense · Commercial and institutional best practices',
    url: 'https://www.epa.gov/watersense/best-management-practices',
    kind: 'Operating guidance',
  },
  air: {
    title: 'DOE · Compressed air opportunities and scoping',
    url: 'https://betterbuildingssolutioncenter.energy.gov/better-plants/compressed-air',
    kind: 'Operating guidance',
  },
  irs: {
    title: 'IRS Publication 583 · Business records',
    url: 'https://www.irs.gov/publications/p583',
    kind: 'Regulatory reference',
  },
  acquisitions: {
    title: 'BizBuySell · 2025 reported business transactions',
    url: 'https://www.bizbuysell.com/news/bizbuysell-2025-fourth-quarter-insight-report/',
    kind: 'Market context',
  },
  financing: {
    title: 'SBA · 7(a) eligible uses and borrower qualifications',
    url: 'https://www.sba.gov/loans/7a-loans/',
    kind: 'Operating guidance',
  },
};

const segment = (label, fit = 0, demand = 0) => ({ label, fit, demand });

// Factors adjust launch cash, unit price, variable cost, fixed overhead and steady-state volume.
function packageMode(key, label, channel, delivery, markets, factors, speed, resilience, validity) {
  return { key, label, channel, delivery, markets, factors, speed, resilience, validity };
}

const local = ['inland', 'coastal'];
const regional = ['inland', 'coastal', 'phoenix'];
const hybrid = [...regional, 'remote'];

const serviceModes = [
  packageMode('dispatch', 'Priority callouts', 'Facility manager direct', 'Quote individual response windows and a separately priced callout.', local, [1.15, 1.23, 1.2, 1.12, 0.73], 7, -8, 'The buyer accepts the minimum callout and the crew can meet the response window.'),
  packageMode('route', 'Scheduled route', 'Route sales to site operators', 'Group jobs by geography and complete them on a planned service day.', local, [1, 1, 1, 1, 1], 4, 3, 'Nearby jobs can be grouped on one drive day without missing deadlines.'),
  packageMode('dealer', 'Dealer work orders', 'Dealer or general contractor', 'Accept written work orders through a trade partner with defined change-order and handoff terms.', regional, [0.95, 0.87, 0.92, 0.86, 1.28], -4, -5, 'The channel leaves enough contribution after discounts, rework and collections lag.'),
  packageMode('program', 'Multi-site service program', 'Regional operations contract', 'Bundle a quarterly inspection or parts allowance with a multi-site annual rate card.', regional, [1.28, 1.38, 1.2, 1.28, 0.62], -10, 7, 'The second site repeats the work and the contract allocates parts and trip costs.'),
];

const facilityModes = [
  packageMode('walkthrough', 'Paid site assessment', 'Owner or manager direct', 'Deliver a photo-backed condition assessment with prioritized work items.', local, [0.68, 0.73, 0.62, 0.73, 1.25], 8, 3, 'The buyer pays for findings independently of follow-on trade work.'),
  packageMode('project', 'Fixed-scope project', 'Property service bidding', 'Price one site and a written closeout with exclusions and change-control terms.', regional, [1, 1, 1, 1, 1], 0, 0, 'The site can be scoped safely and the buyer approves documented acceptance criteria.'),
  packageMode('portfolio', 'Portfolio agreement', 'Property management company', 'Standardize checklists across a portfolio and report recurring exceptions.', regional, [1.34, 1.55, 1.43, 1.24, 0.65], -9, 5, 'Two sites accept the same deliverable and category pricing.'),
  packageMode('whitelabel', 'White-label field work', 'Licensed trade or service firm', 'Supply tightly bounded field support under the partner’s approved process.', local, [0.87, 0.88, 0.91, 0.9, 1.18], 3, -4, 'Licensing, safety responsibility and insurance allocation are documented in the trade agreement.'),
];

const logisticsModes = [
  packageMode('shift', 'Shift pilot', 'Warehouse supervisor direct', 'Test one shift or one flow and reconcile exceptions before sign-off.', local, [0.72, 0.75, 0.7, 0.78, 1.2], 9, 2, 'A one-shift test yields measurable cycle-time, handling or accuracy data.'),
  packageMode('lane', 'Single-site rollout', 'Operations budget', 'Package one site’s flow, change log and operating handoff.', regional, [1, 1, 1, 1, 1], 1, 0, 'A plant lead owns the ongoing process and can approve economic benefits.'),
  packageMode('network', 'Network program', 'Regional logistics group', 'Deploy a common process across sites with separate acceptance and escalation by site.', regional, [1.45, 1.7, 1.55, 1.35, 0.58], -12, -3, 'A second site produces comparable results and margin after travel and training.'),
  packageMode('partner', 'Channel add-on', 'Logistics or packaging vendor', 'Attach the service to the vendor’s existing account work with a written scope split.', regional, [0.9, 0.88, 0.89, 0.84, 1.23], -2, 3, 'Data access and liability are allocated explicitly and the channel discount is covered.'),
];

const professionalModes = [
  packageMode('diagnostic', 'Diagnostic', 'Owner referral', 'Deliver a paid current-state review and prioritized list of changes.', hybrid, [0.65, 0.68, 0.55, 0.72, 1.31], 11, 2, 'The business pays for the diagnosis and gives permission to use the sample data.'),
  packageMode('implementation', 'Implementation', 'Department head direct', 'Install the agreed process for one team and train a named process owner.', hybrid, [1, 1, 1, 1, 1], 1, 0, 'The client assigns a process owner and signs off on a before/after measurement.'),
  packageMode('retainer', 'Managed monthly service', 'Operations manager direct', 'Operate a monthly review cycle with a response policy and human approvals.', hybrid, [1.15, 0.68, 0.58, 1.10, 1.7], -4, 5, 'The client renews after the pilot and recurring work fits the service allowance.'),
  packageMode('partner', 'White-label delivery', 'Professional-services partner', 'Deliver the bounded workstream for a partner who owns the customer agreement.', hybrid, [0.9, 0.82, 0.85, 0.81, 1.27], 3, -5, 'The parties document access and quality duties and agree to a wholesale price.'),
];

const aiModes = [
  packageMode('evaluation', 'Workflow evaluation', 'Owner or operator direct', 'Use a blinded historical sample to compare drafts with the current human baseline.', hybrid, [0.67, 0.66, 0.56, 0.68, 1.23], 9, 5, 'The buyer supplies an authorized sample and pays for a diagnosis with measured errors.'),
  packageMode('concierge', 'Human-reviewed pilot', 'Department head direct', 'Run a bounded pilot with an approval queue and manual fallback.', hybrid, [1, 1, 1, 1, 1], 2, 4, 'The pilot meets the pre-agreed error and review-time threshold.'),
  packageMode('managed', 'Managed workflow', 'Operations subscription', 'Operate a recurring workflow with exception and change logs.', hybrid, [1.3, 0.84, 0.72, 1.18, 1.55], -5, 0, 'The buyer renews at measured inference, review and support cost.'),
  packageMode('integrator', 'Integrator package', 'Authorized IT partner', 'Deliver an integration package under the partner’s permissions and support agreement.', hybrid, [1.5, 1.4, 1.35, 1.15, 0.71], -12, -7, 'The system owner approves data handling and integration access before any production connection.'),
];

const softwareModes = [
  packageMode('template', 'Paid toolkit', 'Industry association or direct', 'Sell a documented template and charge separately for setup or cleanup.', hybrid, [0.59, 0.47, 0.39, 0.55, 2.1], 13, 3, 'Buyers can use the tool with minimal support and sales cover ongoing maintenance.'),
  packageMode('service', 'Concierge deployment', 'Direct to team lead', 'Deploy one client workspace with hands-on setup and a written support allowance.', hybrid, [0.87, 1.42, 1.55, 0.8, 0.63], 5, 0, 'The buyer pays for onboarding and setup time can be repeated at target cost.'),
  packageMode('subscription', 'Team subscription', 'Self-serve plus direct outreach', 'Bundle core usage, renewal, and a capped support allowance in a monthly license.', hybrid, [1, 1, 1, 1, 1], -4, 2, 'Teams pay and stay after initial setup with acceptable churn and support burden.'),
  packageMode('distribution', 'Distributor edition', 'Software reseller or trade dealer', 'Provide an approved white-label or reseller edition with a narrower feature set.', hybrid, [1.43, 1.18, 1.06, 1.22, 1.24], -12, -6, 'One partner signs a volume or minimum commitment that covers customization.'),
];

const learningModes = [
  packageMode('sample', 'Paid sample', 'Program or content manager', 'Deliver one approved module or file set to establish quality and revision effort.', hybrid, [0.6, 0.57, 0.51, 0.65, 1.43], 10, 3, 'The buyer pays for a sample and signs off on format and accessibility criteria.'),
  packageMode('cohort', 'Cohort project', 'Training or membership budget', 'Package a complete cohort or publication series with a fixed review schedule.', hybrid, [1, 1, 1, 1, 1], 1, 0, 'A real cohort confirms the content is useful and review cycles fit the price.'),
  packageMode('license', 'Annual content license', 'Training lead or library program', 'License approved content with scheduled updates and rights to local use.', hybrid, [1.35, 1.34, 1.2, 1.21, 0.82], -6, 4, 'Buyers pay for updates after using the first edition and confirm content rights.'),
  packageMode('agency', 'Agency production', 'Instructional-design or media agency', 'Supply production or QA with agency-owned scope and final review.', hybrid, [0.9, 0.82, 0.85, 0.84, 1.29], 0, -4, 'The wholesale workflow leaves margin after agency revisions and quality checks.'),
];

const consumerModes = [
  packageMode('pickup', 'Scheduled pickup', 'Neighborhood booking', 'Book a defined collection window and deliver within a limited service radius.', local, [0.9, 1, 1, 0.92, 1], 8, -2, 'Pickup density and punctuality support the quote after travel.'),
  packageMode('dropoff', 'Drop-off partner', 'Local merchant referral', 'Use a partner drop point with written custody, fee and handoff rules.', local, [0.72, 0.88, 0.82, 0.82, 1.29], 4, 4, 'The partner supplies measured referral volume and custody is documented.'),
  packageMode('bundle', 'Property bundle', 'Property operator direct', 'Offer a prepriced batch for tenant, guest, or event turnaround.', regional, [1.15, 1.32, 1.23, 1.12, 0.81], -4, 3, 'Batched orders cut unit handling time and written terms allocate damage and refunds.'),
  packageMode('contract', 'Seasonal service plan', 'Operator renewal contract', 'Sell defined repeat visits or allotments on a seasonal service calendar.', regional, [1.3, 1.47, 1.27, 1.3, 0.74], -10, 3, 'One repeat season confirms utilization, damage, cancellation and renewal assumptions.'),
];

const resourceModes = [
  packageMode('baseline', 'Paid baseline', 'Facilities or utility lead', 'Measure one cost or resource stream and document the baseline with the owner.', regional, [0.72, 0.7, 0.62, 0.78, 1.21], 7, 4, 'Meter, invoice or operator data can produce a credible baseline.'),
  packageMode('project', 'Verified improvement project', 'Owner or facilities team', 'Scope an intervention with a qualified trade and compare before/after performance.', regional, [1, 1, 1, 1, 1], 0, 0, 'A qualified person owns execution and measured benefits justify it.'),
  packageMode('monitor', 'Monitoring agreement', 'Facilities renewal budget', 'Trend confirmed readings and escalate anomalies to a named human owner.', regional, [1.18, 0.78, 0.69, 1.22, 1.42], -4, 5, 'Data are usable and response costs fit the monthly fee.'),
  packageMode('partner', 'Contractor enablement', 'Equipment or service partner', 'Give the partner verified measurements or documentation for its authorized work.', regional, [0.87, 0.89, 0.87, 0.88, 1.17], -3, -4, 'The customer permits data sharing and the partner agrees to review boundaries.'),
];

const growthModes = [
  packageMode('test', 'One-job pilot', 'Internal pilot', 'Test one job, supplier, or workflow and log real cost and time.', hybrid, [0.55, 1, 1, 1, 1], 10, 5, 'The team identifies recoverable leakage with verifiable records.'),
  packageMode('review', 'Monthly operating review', 'Internal operations owner', 'Measure the relevant exception and resolve it at the monthly operating review.', hybrid, [1, 1, 1, 1, 1], 0, 4, 'Routine cost reductions remain after adding ongoing review labor.'),
  packageMode('policy', 'Field-to-office policy', 'Internal crew and office leads', 'Assign responsibilities, handoff rules, thresholds and a written exception path.', regional, [1.14, 1, 1, 1, 1], -3, 3, 'Both field and office owners can operate the new process through a full cycle.'),
  packageMode('bookkeeper', 'Independent reconciliation', 'Authorized bookkeeping or purchasing partner', 'Compare two independently maintained records and require approval to change terms.', hybrid, [1.29, 1, 1, 1, 1], -6, 7, 'The bookkeeper or reviewer confirms authorization, evidence and amount.'),
];

const acquisitionModes = [
  packageMode('asset', 'Asset purchase', 'Broker or direct owner', 'Underwrite a purchase of specifically identified assets, obligations and transferable work.', regional, [1, 1, 1, 1, 1], 0, 0, 'Contracts, equipment and relevant licenses can transfer as required.'),
  packageMode('route', 'Customer route carve-out', 'Seller with a non-core route', 'Underwrite a scoped route or book with explicit transition support and contract consents.', regional, [0.68, 1, 1, 1, 1], 3, -5, 'Customers consent where required and revenue follows the transferred route.'),
  packageMode('team', 'Manager-retained acquisition', 'Seller or broker', 'Underwrite a manager-run business including compensation, retention and key-person downside.', regional, [1.25, 1, 1, 1, 1], -4, -4, 'A capable manager stays under signed terms and cash covers market-rate replacement.'),
  packageMode('staged', 'Staged buy-in', 'Owner succession conversation', 'Evaluate a phased ownership transfer with counsel and explicit milestone and exit protections.', regional, [0.86, 1, 1, 1, 1], -11, 2, 'Due diligence supports the initial commitment, decision rights and a feasible exit.'),
];

function archetype(key, title, ratings, launchCash, economics, applications, workflow, checkpoint, test, kill) {
  const [fit, demand, speed, resilience, readiness] = ratings;
  return { key, title, fit, demand, speed, resilience, readiness, launchCash, economics, applications, workflow, checkpoint, test, kill };
}

const unit = (label, price, variable, fixed, targetUnits) => ({ label, price, variable, fixed, targetUnits });

const commercialBuyers = [
  segment('Multi-site restaurants', 4, 4), segment('Hotels with food service', 2, 2),
  segment('Institutional kitchens', 0, 1), segment('Food halls and operators', -1, 0),
  segment('Commissary kitchens', 1, 2),
];

const facilityBuyers = [
  segment('Multifamily operators', 2, 3), segment('Self-storage operators', 0, 2),
  segment('Neighborhood retail centers', 2, 2), segment('Small industrial properties', 3, 1),
  segment('Community facilities', -2, -2),
];

const industrialBuyers = [
  segment('Third-party warehouses', 1, 4), segment('Food distributors', 3, 2),
  segment('Machine job shops', 5, 1), segment('Building-products warehouses', 3, 1),
  segment('Regional e-commerce operators', -1, 2),
];

const workforceBuyers = [
  segment('Specialty contractors', 4, 3), segment('Field-service companies', 3, 3),
  segment('Small manufacturers', 3, 1), segment('Property management teams', 1, 1),
  segment('Multi-site franchisees', 0, 2),
];

const automationBuyers = [
  segment('Specialty trade offices', 4, 4), segment('Facilities service desks', 3, 3),
  segment('Equipment distributors', 3, 2), segment('Rental operations teams', 0, 2),
  segment('Building-products suppliers', 3, 3),
];

const productBuyers = [
  segment('Fabricators and installers', 4, 3), segment('Foodservice operators', 4, 2),
  segment('Custom job shops', 3, 2), segment('Commercial facilities teams', 2, 3),
  segment('Specialty distributors', 0, 1),
];

const educationBuyers = [
  segment('Technical training schools', 3, 2), segment('Trade associations', 2, 1),
  segment('Museum education teams', -2, 0), segment('Employer training groups', 3, 3),
  segment('Workforce nonprofits', 0, -1),
];

const consumerBuyers = [
  segment('Apartment communities', 2, 3), segment('Relocation coordinators', 0, 1),
  segment('Staging operators', 1, 2), segment('Short-stay property operators', 1, 3),
  segment('Small event venues', -1, 0),
];

const resourceBuyers = [
  segment('Commercial laundries', 0, 3), segment('Small food manufacturers', 3, 2),
  segment('Light manufacturers', 3, 2), segment('Warehouse sites', 1, 1),
  segment('Hospitality operators', 1, 2),
];

const ownerBuyers = [
  segment('Sheet-metal shops', 5, 3), segment('Equipment service firms', 4, 3),
  segment('Cabinetry installers', 2, 1), segment('Sign and display shops', 1, 1),
  segment('Machinery repair firms', 3, 1),
];

const groups = [
  {
    sector: 'Commercial fabrication',
    category: 'Growth',
    buyers: commercialBuyers,
    modes: serviceModes,
    sources: [evidence.restaurant, evidence.cslb],
    unknown: 'Site rules, material specifications, insurance, drive times and approved field scope drive actual economics.',
    items: [
      archetype('stainless-repair', 'Stainless surface and fixture repairs', [90, 74, 77, 64, 54], 23500, unit('work orders', 650, 325, 3600, 23),
        ['Damaged prep edges and non-powered counters', 'Back-of-house service counters', 'Worn tray returns and prep station edges', 'Damaged shared-kitchen counter trim', 'Recurring worktable seam and trim repairs'],
        'Turn photos and service requests into a draft scope, materials list and dispatch note.',
        'A qualified operator verifies dimensions, material, food-contact scope, safety, license and final release.',
        'Price three independent paid jobs and time travel, shop work, on-site labor and payment.',
        'Stop if site authorization, safe work conditions or verified job contribution cannot be achieved.'),
      archetype('fabricated-spares', 'Short-run replacement assemblies', [91, 70, 64, 64, 63], 39000, unit('part orders', 950, 550, 6000, 30),
        ['Documented drip trays and splash guards', 'Room-service prep station inserts', 'Approved tray-line replacement components', 'Standardized shared-kitchen dividers', 'Batchable stainless cart shelves'],
        'Compare repeat order patterns, draft approved part records and flag supplier delays.',
        'Shop lead verifies drawings, tolerances, materials, food-equipment acceptance and end-use details.',
        'Ask two buyers for a paid sample, then measure yield, packing cost and reorder intent.',
        'Stop if the drawing scope is uncontrolled or freight and scrap eliminate the target contribution.'),
      archetype('wall-protection', 'Washable wall and corner protection', [83, 67, 64, 57, 45], 28500, unit('packages', 3850, 2725, 4500, 6),
        ['Dish-line corner guards', 'Service corridor protection', 'Kitchen cart-impact panels', 'Shared prep room splash protection', 'Wash-down staging room protection'],
        'Organize site photos and draft takeoffs from released drawings.',
        'A qualified field lead verifies measurements, attachment design, wall assemblies and approvals.',
        'Quote a small defined installation after receiving the permitted wall protection detail.',
        'Stop when substrate, clearances, fire rating or license scope remain unresolved.'),
      archetype('joinery-retrofit', 'Modular counter retrofit packages', [85, 68, 58, 53, 50], 34500, unit('packages', 6200, 4200, 5200, 5),
        ['Back-bar non-powered stainless covers', 'Buffet counter replacement trims', 'Serving-line stainless cladding', 'Vendor stall pass-through components', 'Sanitation counter replacement inserts'],
        'Collect versioned field photos, approved dimensions and client comments into a draft proposal.',
        'Estimator and shop lead verify field dimensions, scope boundaries and signed drawing release.',
        'Price one small retrofit and compare shutdown time with a quoted replacement.',
        'Stop if operator downtime or drawing uncertainty cannot be priced or controlled.'),
      archetype('field-closeout', 'Kitchen asset measurement and closeout', [88, 62, 75, 71, 71], 10500, unit('site visits', 1350, 690, 2900, 9),
        ['Closeout checklists for repeat remodels', 'Back-of-house item and warranty registers', 'Serving-line scope and condition records', 'Handoff inventories across vendor stalls', 'Facility drawings and asset identification'],
        'Extract item identifiers and compile dated photos and records for review.',
        'Field lead verifies measurements and source rights. An authorized buyer accepts the record.',
        'Sample one site and measure corrections, delivery time and the buyer’s willingness to pay.',
        'Stop if record access, drawing rights or accepted deliverable criteria remain unavailable.'),
    ],
  },
  {
    sector: 'Property and facilities',
    category: 'Business',
    buyers: facilityBuyers,
    modes: facilityModes,
    sources: [evidence.census, evidence.cslb],
    unknown: 'Verify actual property count, third-party work authorization, local scope, tenant rules and site access.',
    items: [
      archetype('turnover-scope', 'Turnover condition and vendor coordination', [67, 73, 75, 64, 62], 11500, unit('sites', 950, 470, 2400, 9),
        ['Unit readiness and appliance notes', 'Vacated unit condition records', 'Small-shop lease handoff notes', 'Industrial suite punch coordination', 'Multipurpose room turnover records'],
        'Assemble time-stamped photos, estimate categories and open issues.',
        'Property owner authorizes access and approves vendor scope. Licensed tasks stay with qualified trades.',
        'Complete one paid turnover record and compare callbacks and delivery time.',
        'Stop if the buyer requires unsupported inspection credentials or unsupervised key access.'),
      archetype('floor-graphics', 'Wayfinding and floor-marking refresh', [65, 66, 66, 57, 49], 26000, unit('site packages', 2800, 1575, 4200, 6),
        ['Approved garage and amenities labels', 'Unit row and entry markers', 'Tenant delivery paths and service bays', 'Warehouse pedestrian-path refresh', 'Event-space directional markings'],
        'Generate sign schedules and map draft placement from approved layouts.',
        'Site representative verifies accessible routes, safety boundaries, emergency egress and required licensing.',
        'Quote one approved refresh and measure prep time and maintenance requirements.',
        'Stop if circulation or code requirements cannot be confirmed at the actual site.'),
      archetype('sensor-review', 'Water sensor coverage review', [59, 68, 63, 56, 61], 12400, unit('site packages', 2100, 1170, 3100, 6),
        ['Laundry and utility room alert coverage', 'Exposed supply and roof drain watch points', 'Tenant service room alert review', 'Janitorial and mechanical-area alerts', 'Kitchen and multipurpose facility checks'],
        'Inventory approved sensor feeds and draft escalation and battery-replacement schedules.',
        'Site owner approves device placement and contact rules. A qualified plumber handles regulated work.',
        'Run a supervised test and measure false alerts and staff response times.',
        'Stop if nobody accepts alert ownership, the data cannot be scoped or placements require unpriced regulated work.'),
      archetype('asset-tags', 'Asset inventory and QR handoff', [73, 68, 72, 65, 67], 13900, unit('sites', 2350, 1250, 3100, 6),
        ['Shared-area assets and service warranties', 'Doors, locks and gate equipment', 'Common facilities and signage assets', 'Approved equipment and service checkpoints', 'Room equipment and warranty manuals'],
        'Normalize model numbers and link QR records to owner-approved maintenance documents.',
        'Client confirms identifiers, access level, durable tags and update ownership.',
        'Tag one representative area and verify independent spot checks.',
        'Stop if equipment cannot be tagged unobtrusively or data accuracy drops below the customer threshold.'),
      archetype('condition-photo', 'Photo-backed condition trend reports', [67, 59, 73, 62, 62], 9800, unit('sites', 870, 430, 2450, 10),
        ['Common-area wear and open issues', 'Door and exterior enclosure condition', 'Service corridor recurring damage', 'Loading-area and floor wear records', 'Room setup and recurring facility issues'],
        'Group comparable dated photos and prepare a draft issue history.',
        'Field personnel verify locations and exclude private areas and technical sign-off.',
        'Build one before/after history and compare how often owners act on reported issues.',
        'Stop if owners already have equivalent records or cannot use the reports to prioritize work.'),
    ],
  },
  {
    sector: 'Industrial and logistics',
    category: 'Business',
    buyers: industrialBuyers,
    modes: logisticsModes,
    sources: [evidence.census, evidence.osha],
    unknown: 'Unit handling time, volume consistency, warehouse access and claims terms require observation at the actual operation.',
    items: [
      archetype('returns-grading', 'Returns grading and triage', [63, 74, 66, 59, 64], 21600, unit('weekly batches', 1700, 1000, 3400, 8),
        ['Mixed general merchandise returns', 'Sealed packaging returns held for authorized disposition', 'Machined parts return holds', 'Building-material packaging returns', 'Direct-to-consumer product condition batches'],
        'Suggest grades from authorized photos and route uncertain cases to the owner.',
        'Owner approves disposition, safety or contamination decisions, custody and credits.',
        'Grade one labeled batch against the owner’s existing outcomes and compare cost per unit.',
        'Stop when loss allocation, product disposition, security or turnaround responsibilities are unclear.'),
      archetype('fixture-reuse', 'Reusable transport fixtures and carriers', [78, 67, 60, 58, 54], 37000, unit('accepted batches', 5300, 3400, 4900, 5),
        ['Returnable parcel staging fixtures', 'Approved packaging carts', 'Light-duty part dividers and cradles', 'Reusable accessory bins', 'Local returns transport inserts'],
        'Track inventory cycles and create draft order sheets from released specs.',
        'Qualified personnel approve load, material, handling, sanitation and use boundaries.',
        'Run one paid return cycle and measure loss, damage and recovery labor.',
        'Stop if load evidence is incomplete or recovery costs erase reuse value.'),
      archetype('dock-spares', 'Loading-area spare-part inventory', [73, 64, 63, 66, 66], 22500, unit('site packages', 2900, 1770, 3200, 5),
        ['Frequently replaced receiving-area items', 'Non-powered door and staging accessories', 'Receiving table wear components', 'Approved protection hardware and spares', 'Parcel and tote staging consumables'],
        'Consolidate authorized purchases and propose reorder levels for approval.',
        'Site lead verifies compatibility and excludes structural or regulated safety equipment from substitutions.',
        'Document ten recurrent parts and verify stock-out cost versus carrying cost.',
        'Stop if replenishment transactions cannot be reconciled or substitute liability is unresolved.'),
      archetype('handling-analysis', 'Handling capacity and slotting review', [63, 66, 67, 64, 67], 14800, unit('site projects', 4150, 2360, 3350, 4),
        ['Travel paths and temporary staging bottlenecks', 'Approved case movements and replenishment patterns', 'Rack and job queue travel paths', 'Variable-length inventory flow', 'Parcel picking and replenishment cycles'],
        'Summarize authorized timestamp logs and flag concentrated delay locations.',
        'Warehouse supervisor checks safety, employee privacy, capacity and any proposed layout changes.',
        'Compare blind time samples and cost before and after a small reversible change.',
        'Stop if measurement is too noisy or changes conflict with safety and aisle requirements.'),
      archetype('freight-audit', 'Freight invoice and exception audit', [64, 69, 76, 71, 75], 9400, unit('monthly batch reviews', 1500, 630, 2500, 8),
        ['Accessorial charges on managed shipments', 'Temperature-handling invoice exceptions', 'Expedite and small-pallet surcharges', 'Oversize and re-delivery exceptions', 'Parcel dimensional and return fees'],
        'Match approved invoices to rate cards and create a review queue for exceptions.',
        'Customer validates charges and submits disputes from an authorized account. No brokerage is assumed.',
        'Review an authorized 30-day sample and classify confirmed, explainable and unresolved charges.',
        'Stop if contract terms and shipment records cannot substantiate recoverable leakage.'),
    ],
  },
  {
    sector: 'Workforce and operations',
    category: 'Business',
    buyers: workforceBuyers,
    modes: professionalModes,
    sources: [evidence.sba, evidence.osha],
    unknown: 'Labor and workflow baselines, HR scope and confidentiality terms must be checked with the customer.',
    items: [
      archetype('onboarding', 'Employee onboarding records and routines', [67, 71, 71, 64, 74], 8700, unit('team packages', 1900, 950, 2600, 6),
        ['Jobsite orientation packet tracking', 'Ride-along and uniform paperwork', 'Workstation assignment checklists', 'Property policies and task handoff', 'Store orientation checklist tracking'],
        'Draft approved onboarding tasks and flag incomplete records.',
        'Employer verifies hiring, pay, eligibility, accommodations and record access with qualified personnel.',
        'Measure administrative minutes and missed tasks across two hires using authorized records.',
        'Stop if anyone expects automated employment decisions or unapproved employee-data access.'),
      archetype('service-dispatch', 'Dispatch and response-time operations', [74, 70, 73, 65, 75], 12200, unit('team packages', 2600, 1380, 3100, 6),
        ['Installation crew schedule slots', 'Issue and route intake handoffs', 'Field service request windows', 'Maintenance vendor triage', 'Store incident assignment'],
        'Normalize work requests and prepare dispatch suggestions with confidence and owner fields.',
        'Dispatcher approves assignments, emergency triage and customer-facing changes.',
        'Time a week of request intake, cancellations and handoff errors before a pilot.',
        'Stop if the tool moves work without human authority or shifts produce more missed deadlines.'),
      archetype('training-register', 'Training evidence and renewal tracking', [65, 64, 70, 66, 72], 9800, unit('team packages', 2150, 1000, 2850, 6),
        ['Site orientation and credential expiry', 'Vehicle and safety training records', 'Workstation training sign-offs', 'Pool and facilities safety records', 'Food-handling training expiration reminders'],
        'Import approved completion records and surface expiry, missing signatures and exceptions.',
        'Qualified employer verifies actual training, privacy, credentials and required records.',
        'Reconcile 30 records with official evidence and verify exceptions with the owner.',
        'Stop if records cannot be validated or the customer expects a compliance guarantee.'),
      archetype('work-instructions', 'Bilingual operating instruction development', [71, 69, 74, 65, 79], 9700, unit('procedure sets', 2400, 1130, 2800, 5),
        ['Change-order and closeout handoffs', 'Arrival, handoff and field report routines', 'Material issue and quality handoff', 'Tenant request and incident logging', 'Shift handover and supply reconciliation'],
        'Draft approved process diagrams and bilingual text for specialist review.',
        'A bilingual subject expert checks meaning, safety and applicability before publication.',
        'Pilot a non-safety-critical process with native speakers and observe mistakes and rework.',
        'Stop if the instructions lack an owner or a qualified reviewer for technical wording.'),
      archetype('purchasing-intake', 'Purchase request and exception workflow', [73, 68, 68, 70, 78], 14400, unit('team packages', 3300, 1700, 3300, 5),
        ['Urgent material requests and signed quotes', 'Vehicle stock and field parts requests', 'Reorder approvals and work order links', 'Vendor purchase authorization', 'Approved replenishment and invoice matches'],
        'Match requisitions to authorized quotes and highlight price, schedule and quantity gaps.',
        'An authorized approver verifies vendor terms, permissions and each external order.',
        'Compare actual purchase delays and duplicate orders over a one-month sample.',
        'Stop if purchase authority is unclear or exceptions take longer to resolve than the baseline.'),
    ],
  },
  {
    sector: 'AI workflow services',
    category: 'Business',
    buyers: automationBuyers,
    modes: aiModes,
    sources: [evidence.sba, evidence.nist],
    unknown: 'Verify sample access, error costs, review time, model usage fees and buyers’ willingness to pay.',
    items: [
      archetype('voice-intake', 'AI-assisted inbound intake', [74, 77, 75, 58, 83], 11500, unit('customer-month packages', 1500, 790, 3000, 8),
        ['Quote requests and jobsite service intake', 'Site issue categorization and callbacks', 'Parts availability and buyer questions', 'Reservation inquiries and return questions', 'Tier-one product inquiry routing'],
        'Extract request fields, summarize calls with approved consent and route to a human queue.',
        'Operator owns consent, identity verification, pricing, emergency handling and outbound responses.',
        'Use synthetic then authorized examples to compare routing accuracy and review load.',
        'Stop if consent is unresolved, critical requests misroute or manual follow-up cost consumes the service fee.'),
      archetype('form-extraction', 'AI-assisted document capture', [76, 72, 77, 65, 87], 12900, unit('customer-month packages', 1650, 775, 3450, 8),
        ['Takeoffs, bid intake and receipt fields', 'Work orders and inspection note indexing', 'Packing slip and purchase order capture', 'Rental return forms and inspection snippets', 'Catalog and spec-sheet field capture'],
        'Extract structured fields with page citations and force ambiguous items into a queue.',
        'Reviewer validates every consequential field before data enters a system of record.',
        'Benchmark 50 approved documents on exact-field match, exception rate and time saved.',
        'Stop if high-impact errors slip through or human review is slower than the existing process.'),
      archetype('revision-diff', 'AI-assisted quote and scope change review', [86, 71, 69, 63, 81], 17300, unit('team-month packages', 2350, 1190, 3900, 7),
        ['Drawing and takeoff revisions', 'Updated service scopes and SLA changes', 'Revised parts substitutions and quotes', 'Contract amendments and rate card changes', 'Vendor spec revisions and substitutions'],
        'Draft source-linked comparisons and tag changes for review.',
        'Estimator or contract owner verifies controlling versions and approves pricing, dimensions and notice.',
        'Compare known redlines to draft output and track misses on high-impact scope changes.',
        'Stop if high-impact changes are missed or source attribution is too costly to correct.'),
      archetype('inventory-forecast', 'AI-assisted inventory and workload planning', [64, 67, 59, 57, 78], 20400, unit('team-month packages', 2300, 1240, 4300, 7),
        ['Raw materials tied to open work', 'Upcoming site tickets and common spares', 'Dealer order cycles and restocks', 'Reservations and asset availability', 'Seasonal product replenishment'],
        'Compare an interpretable baseline with forecast suggestions and disclose uncertainty.',
        'Human owner chooses reorder and capacity decisions and validates unusual events.',
        'Use a time-ordered backtest and compare bias, error and service levels with a simple baseline.',
        'Stop if a basic baseline performs as well or the buyer cannot use the added signal.'),
      archetype('policy-search', 'Source-linked team knowledge search', [70, 73, 72, 61, 84], 15300, unit('team-month packages', 1900, 850, 3900, 8),
        ['Approved work instructions and contract exclusions', 'Facility manuals and issue escalation procedures', 'Catalog specs and return procedures', 'Rental manuals and branch procedures', 'Approved product data and service terms'],
        'Retrieve permission-filtered references, cite sections and flag missing support.',
        'Document owner approves the corpus, access, answer thresholds and escalation paths.',
        'Evaluate known-answer questions and permissions with a held-back test set.',
        'Stop if the system exposes restricted text or repeatedly gives unsupported answers.'),
    ],
  },
  {
    sector: 'Software and data products',
    category: 'Business',
    buyers: productBuyers,
    modes: softwareModes,
    sources: [evidence.census, evidence.nist],
    unknown: 'Commercial willingness to pay, onboarding burden and system integration are unverified.',
    items: [
      archetype('warranty-register', 'Warranty and installed-asset tracking', [74, 68, 72, 60, 70], 21800, unit('active account-months', 420, 150, 3700, 24),
        ['Installed counters and trim workmanship terms', 'Kitchen equipment warranties', 'Custom job fixture warranty and service records', 'Facilities asset warranty alerts', 'Product service and authorized return dates'],
        'Extract dates and serials from authorized records and draft reminder queues.',
        'Account owner verifies contract terms, access and every warranty representation.',
        'Validate 30 records against source and ask three buyers for paid onboarding.',
        'Stop if buyers will not maintain the records or existing tools already solve the task at lower cost.'),
      archetype('insurance-register', 'Vendor certificate and permit expiry tracking', [70, 66, 75, 60, 73], 19600, unit('active account-months', 335, 122, 3300, 24),
        ['Installer vendor COI review queues', 'Vendor and repair-partner insurance renewals', 'Special-process subcontractor record expiry', 'Contractor access document tracking', 'Authorized logistics provider renewal files'],
        'Index expiration dates and flag missing data in a review queue.',
        'A qualified owner reviews actual coverage and approves vendor status. Recorded expiry never certifies coverage.',
        'Compare 30 historical renewals and show the buyer faster exception handling.',
        'Stop if insurance buyers require automated coverage determinations or records cannot be secured.'),
      archetype('change-register', 'Schedule and dependency change register', [76, 67, 72, 64, 74], 18400, unit('active account-months', 360, 122, 3400, 24),
        ['Install date and drawing dependencies', 'Equipment delivery and service windows', 'Machine work and inspection readiness', 'Shutdown and contractor access schedules', 'Shipment windows and downstream receiving'],
        'Draft source-linked changes and flag loose dependencies and receipt gaps.',
        'The named schedule owner verifies revised dates, carries holds and approves notifications.',
        'Measure misses on two historical weeks then ask a team to pay for a bounded trial.',
        'Stop if existing systems cover the workflow or users cannot identify a decision owner.'),
      archetype('purchase-index', 'Part substitution and vendor quote index', [77, 67, 68, 60, 79], 22600, unit('active account-months', 450, 157, 4000, 22),
        ['Grade, finish and substitution history', 'Kitchen replacement part cross-reference', 'Raw stock and fixture sourcing', 'Approved replacement-equipment comparisons', 'SKU substitution and landed-cost records'],
        'Group approved quotes and surface source-backed attributes, lead times and exclusions.',
        'Buyer and technical owner approve any substitution, eligibility or purchase.',
        'Validate 50 SKUs and measure how often a sourced comparison changes the purchasing decision.',
        'Stop if authoritative sourcing cannot be maintained or a bad substitution exceeds the accepted risk budget.'),
      archetype('capacity-board', 'Shared equipment and crew reservations', [70, 62, 75, 66, 70], 17300, unit('active account-months', 295, 101, 3200, 25),
        ['Equipment booking and install crew windows', 'Kitchen resource and service blackout dates', 'Fixture, machine and operator availability', 'Site resources and access windows', 'Demonstrator and delivery resource windows'],
        'Import approved calendars and propose conflict-free reservations.',
        'Named owner adjudicates conflicts, labor constraints, permissions and notifications.',
        'Prototype a one-resource desk and compare schedule conflicts to the manual baseline.',
        'Stop if publishing schedules without approvals is required or paid adoption remains insufficient.'),
    ],
  },
  {
    sector: 'Training and accessibility',
    category: 'Business',
    buyers: educationBuyers,
    modes: learningModes,
    sources: [evidence.sba, evidence.wcag],
    unknown: 'Confirm accessible format specifications, content ownership, funding and available review bandwidth.',
    items: [
      archetype('accessible-content', 'Accessible document remediation', [57, 67, 78, 67, 77], 8300, unit('file packages', 1400, 680, 2300, 8),
        ['Course handouts and worksheets', 'Conference registration and member packets', 'Exhibit learning materials', 'Internal skill guides', 'Staff and client training resources'],
        'Draft alt text, structure tags and review lists for approved documents.',
        'Human accessibility reviewer runs tool and manual checks. The buyer owns compliance determinations.',
        'Improve one paid document set and verify tags, order, language and keyboard use.',
        'Stop if rights are unavailable or the buyer wants an unsupported legal compliance claim.'),
      archetype('practice-kits', 'Hands-on skill demonstration kits', [64, 63, 67, 57, 51], 19300, unit('kits or batches', 2650, 1590, 3300, 6),
        ['Low-risk material handling practice kits', 'Conference demonstration samples', 'Reusable tactile exhibit-learning materials', 'Workstation practice assembly kits', 'Portable career-orientation kits'],
        'Draft assembly diagrams and release checklists for human review.',
        'Product owner and instructor confirm materials, safety, age suitability and use terms.',
        'Deliver a paid supervised kit and measure loss, setup time, packing and repeat interest.',
        'Stop if supervised safe use or product liability coverage cannot be confirmed.'),
      archetype('caption-workflow', 'Transcript and caption quality service', [55, 64, 83, 72, 85], 6500, unit('media batches', 870, 395, 1870, 9),
        ['Trade demonstration video transcripts', 'Member webinar caption packages', 'Exhibit audio scripts and captions', 'Training media captioning', 'Workshop recordings and learning summary'],
        'Draft time-aligned captions and flag low-confidence speakers and terminology.',
        'Authorized bilingual or domain reviewer verifies names, timing, consent and meaning.',
        'Compare a paid media batch against automatic captions for corrections and turnaround cost.',
        'Stop if review time exceeds pricing or capture and reuse permissions are unclear.'),
      archetype('skill-assessment', 'Practice rubric and assessment design', [59, 59, 74, 57, 78], 10300, unit('assessment sets', 2700, 1340, 2700, 5),
        ['Rubrics for shop practice demonstrations', 'Member professional development practice tasks', 'Educator activity observation sheets', 'Role-specific task practice guides', 'Work readiness practice activities'],
        'Draft formative practice tasks and observation sheets with traceable source material.',
        'Subject expert verifies criteria and program owners perform consequential assessments themselves.',
        'Ask two independent instructors to score sample work and compare agreement.',
        'Stop if rubrics are unreliable or buyers seek automated employment or credential decisions.'),
      archetype('translation-localization', 'Training localization and version upkeep', [62, 64, 76, 62, 81], 9900, unit('module packages', 2200, 1040, 2500, 6),
        ['Approved lab process sheets', 'Member onboarding content', 'Public education modules', 'Multi-site orientation materials', 'Program participation guides'],
        'Draft localized versions and flag terms needing glossary alignment.',
        'A fluent domain reviewer signs off on language, readability and any safety content.',
        'Localize one paid module and measure customer correction rate and change effort.',
        'Stop if qualified review remains unavailable or rights and access terms cannot be verified.'),
    ],
  },
  {
    sector: 'Local durable-goods services',
    category: 'Business',
    buyers: consumerBuyers,
    modes: consumerModes,
    sources: [evidence.census, evidence.sba],
    unknown: 'Local promotion, insurance, turnaround, acquisition cost and custody losses are unverified.',
    items: [
      archetype('furniture-repair', 'Furniture finish and hardware repair', [62, 70, 72, 62, 43], 15900, unit('job bundles', 620, 315, 2400, 13),
        ['Common-area furniture touch-ups', 'Move-damage inventory and minor repair', 'Staging furniture touch-ups', 'Guest unit furniture hardware and finish repairs', 'Event tables and nonstructural surface repairs'],
        'Draft intake photos, damage categories, quotes and time windows for review.',
        'Technician checks material and condition and clears any structural, chemical or product concerns.',
        'Time a paid five-item repair lot and track defects returned under warranty.',
        'Stop if transport or return visits overwhelm contribution or repair safety is uncertain.'),
      archetype('reusable-event-kit', 'Reusable setup kit rentals', [53, 61, 61, 55, 53], 26200, unit('rental orders', 740, 385, 3200, 14),
        ['Resident event dry-goods and signage kits', 'New-home setup resource kits', 'Presentation and staging supplies', 'Guest event setup supplies', 'Decor and marking kit bundles'],
        'Forecast availability and generate draft pick, return and cleaning lists.',
        'Human verifies stock, condition, licenses if applicable, site permission and rental terms.',
        'Track damage, work hours and repeat demand across two small commercial rentals.',
        'Stop if utilization or loss reserves cannot cover inventory replacement.'),
      archetype('secondhand-asset', 'Durable furnishing resale and consolidation', [61, 67, 64, 63, 59], 23100, unit('accepted lots', 1950, 1300, 3200, 9),
        ['Surplus office and amenity furnishings', 'Household downsizing and move-out lots', 'Staging inventory rotation', 'Furniture replacement and resale lots', 'Used venue chairs and non-powered fixtures'],
        'Draft checklists, listing attributes and price ranges from comparable sold items.',
        'Operator verifies title, prohibited or recalled items, condition disclosures and final pricing.',
        'Pre-sell a small approved lot and compare paid pickup, storage and return costs.',
        'Stop if goods cannot be sold within the planned holding window or disposition rights are unclear.'),
      archetype('refurbish-desk', 'Small asset repair intake and routing', [58, 61, 70, 62, 63], 14800, unit('job bundles', 510, 260, 2500, 15),
        ['Approved amenity fixtures and reusable supplies', 'Damaged small goods triage during a move', 'Repair routing for staging accessories', 'Repair queue for hospitality-grade furnishings', 'Furniture and decor repair handoffs'],
        'Sort intake photos and draft decisions between repair, specialist referral and return.',
        'Qualified owner confirms scope and custody and assigns regulated or unsafe items to specialists.',
        'Run a paid small-batch intake and compare cycle time and specialist costs.',
        'Stop if customers expect unqualified repair of regulated or safety-critical equipment.'),
      archetype('site-setups', 'Documented move-in and amenity setup', [58, 65, 73, 66, 55], 12700, unit('setup orders', 650, 330, 2480, 12),
        ['Resident common-area and move-in kits', 'Post-move receipt and non-permanent setup', 'Accessory and display setup documentation', 'Guest-ready inventory and access checks', 'Pre-event non-structural room setup'],
        'Draft approved supplies checklist, appointment confirmations and acknowledgments.',
        'Operator checks owner access, secure key-handling, buyer consent and regulated work boundaries.',
        'Quote three capped setup orders and time travel, receipt checks and rework.',
        'Stop if access and customer privacy cannot be controlled or repeat orders require negative margin.'),
    ],
  },
  {
    sector: 'Energy, water and resource efficiency',
    category: 'Business',
    buyers: resourceBuyers,
    modes: resourceModes,
    sources: [evidence.epa, evidence.air],
    unknown: 'Qualifying equipment, available baseline data, local audit rules and actual savings require verification.',
    items: [
      archetype('air-leak-survey', 'Compressed-air waste survey', [66, 63, 62, 58, 58], 18500, unit('site projects', 4400, 2400, 3900, 4),
        ['Plants with documented pneumatic finishing equipment', 'Facilities with installed pneumatic packaging lines', 'Shops with central compressor headers', 'Distribution sites with pneumatic automation', 'Properties with installed pneumatic controls'],
        'Assemble approved logs and log potential waste findings with confidence levels.',
        'A qualified technician confirms asset scope and safe inspection. Facility owner authorizes any corrective work.',
        'Confirm the site operates meaningful compressed-air equipment, then quote a baseline and qualified repair verification.',
        'Stop if the equipment is absent, safe access is unavailable or the business cannot verify savings.'),
      archetype('water-billing', 'Water use and invoice variance review', [60, 66, 70, 69, 70], 10500, unit('site packages', 2350, 1190, 2800, 6),
        ['Water use per laundry batch', 'Sanitation and wash-down water invoices', 'Process and utility water records', 'Water use in offices and wash stations', 'Laundry, kitchens and guest-use trends'],
        'Match readings, invoices and output to flag unusual changes and data gaps.',
        'Owner confirms rates and readings. Qualified staff verify leaks, plumbing changes and local rules.',
        'Compare the prior 12 months against production or occupancy with a documented baseline.',
        'Stop if meter ownership or denominator data prevents a meaningful comparison.'),
      archetype('demand-review', 'Utility demand and schedule review', [58, 65, 68, 65, 74], 13800, unit('site packages', 3200, 1650, 3300, 5),
        ['Overlapping commercial laundry equipment cycles', 'Coincident production and sanitation loads', 'High-use equipment scheduling patterns', 'Lighting and charging overlap', 'Laundry and back-of-house load timing'],
        'Analyze authorized utility intervals and compare peak schedules with plausible alternatives.',
        'Facility engineer or electrician verifies safe settings and the utility confirms tariff assumptions.',
        'Use actual interval data and exact tariff period for a paid before/after comparison.',
        'Stop if the tariff does not reward changes or production constraints eliminate the proposed schedule.'),
      archetype('materials-waste', 'Material scrap and packaging recovery review', [68, 63, 68, 63, 66], 14500, unit('site projects', 2800, 1430, 3250, 5),
        ['Textile and clean shipping material recovery', 'Clean outer packaging review', 'Metal offcut and consumable reconciliation', 'Pallet and packaging reuse workflow', 'Approved back-of-house packaging recovery'],
        'Normalize approved disposal and purchases, then estimate waste per unit and flag errors.',
        'Owner or qualified waste handler confirms material, applicable rules and documented destinations.',
        'Weigh a representative lot and compare expected value with actual handling and transportation.',
        'Stop if reuse presents sanitation or waste compliance problems or the net recovery is immaterial.'),
      archetype('service-life', 'Maintenance replacement lifecycle analysis', [69, 63, 70, 64, 68], 12200, unit('site projects', 2800, 1380, 3100, 5),
        ['Service records for commercial laundry assets', 'Sanitation and production support assets', 'Shop equipment repair-versus-replace records', 'Handling equipment service histories', 'Non-powered fixtures and commercial support assets'],
        'Extract maintenance events and compare approved repair and replacement cost assumptions.',
        'Equipment owner and qualified specialist verify remaining life, codes and safety-critical decisions.',
        'Compare four owner-supplied replacement cases against documented lifetime expenses.',
        'Stop if records are insufficient or decisions depend on engineering outside the proposed scope.'),
    ],
  },
  {
    sector: 'Existing-business cash improvement',
    category: 'Growth',
    buyers: ownerBuyers,
    modes: growthModes,
    sources: [evidence.irs, evidence.sba],
    unknown: 'The amount depends on authorized books, contracts, actual labor burden and owner-approved operating changes.',
    items: [
      archetype('collections-improvement', 'Receivables and deposit changes', [89, 73, 75, 77, 77], 4800, null,
        ['Deposits and signed field change orders', 'Service tickets, approvals and invoice timing', 'Material deposits and milestone billing', 'Fabrication approvals and installation collections', 'Parts deposits, signature and dispatch timing'],
        'Flag invoice timing mismatches and prepare due-date and exceptions registers.',
        'Owner approves billing terms, customer communications and any external system write.',
        'Reconcile ten recent jobs and measure days from cost incurred to collectible invoice and cash receipt.',
        'Stop if contracts prevent the improvement or faster billing creates larger disputes and write-offs.'),
      archetype('costing-improvement', 'Estimate-to-actual margin recovery', [92, 70, 74, 76, 79], 5700, null,
        ['Field time, stainless yield and job scope', 'Travel, labor burden and callback cost', 'Hardware, custom work and installation time', 'Material usage, artwork and field scope', 'Parts, setup and technician burden'],
        'Compare estimate and actual line items and surface unattributed time, scrap and write-offs.',
        'Owner verifies cost allocation and scope, then approves any pricing or customer change.',
        'Reconcile the last ten closed orders and identify measurable recurring gaps in pricing or execution.',
        'Stop if the data are too incomplete to allocate material costs or the remedy costs more than recovered margin.'),
      archetype('stock-improvement', 'Purchasing and stock conversion', [86, 69, 71, 73, 74], 6400, null,
        ['Stainless sheet, hardware and shop supply stock', 'Van inventory and critical spare parts', 'Standard hardware and sheet stock', 'Panels, adhesives and recurring hardware', 'Repair parts and consumables'],
        'Compare authorized order data, cycle counts and job usage to identify slow stock and duplicates.',
        'Owner reviews actual reorder levels, part substitutions and vendor terms before approving any purchase.',
        'Reconcile 30 items, price actual stock-out and carrying costs, and trial one bounded replenishment change.',
        'Stop if service levels or install readiness fall, or terms and working capital fail to improve.'),
    ],
  },
  {
    sector: 'Business acquisitions',
    category: 'Acquisition',
    buyers: ownerBuyers,
    modes: acquisitionModes,
    sources: [evidence.acquisitions, evidence.financing],
    unknown: 'Illustrative total funds at close. Target valuation, contract transfer, working capital and financing require transaction-specific diligence.',
    items: [
      archetype('recurring-route-deal', 'Recurring commercial work acquisition', [78, 67, 42, 48, 67], 432000, null,
        ['Repeat stainless repair clients', 'Commercial service agreements and technicians', 'Cabinet maintenance and warranty service contracts', 'Repeat display and signage service accounts', 'Recurring machine maintenance service clients'],
        'Reconcile lawful seller disclosures and organize customer concentration, renewal and bank verification.',
        'Buy-side team verifies tax and bank evidence, contract consent, licensing, employee retention and all terms.',
        'Rebuild trailing 12-month cash after owner replacement and stress the loss of the largest account.',
        'Stop on unreconciled earnings, unusable contracts, uninsured liability or inadequate cash after debt.'),
      archetype('capacity-deal', 'Specialty operating capacity acquisition', [85, 64, 36, 44, 62], 610000, null,
        ['Fabrication equipment and job-shop systems', 'Service depot equipment and spare inventory', 'Custom cabinet production assets and book', 'Display fabrication assets and work orders', 'Machine rebuild fixtures and work-in-progress'],
        'Classify seller-authorized asset, backlog and operating records and draft a diligence tracker.',
        'Experts verify title, liens, environmental and safety exposure, assets, work rights, and equipment condition.',
        'Compare capacity purchase with outsourcing equivalent work and verify real utilization and equipment value.',
        'Stop if the target needs more unpriced recapitalization than the standalone economics support.'),
    ],
  },
];

export const ideaUniverseMethod = {
  cutoff,
  archetypes: 50,
  buyerApplicationsPerArchetype: 5,
  deliveryModelsPerApplication: 4,
  sampleKind: 'Structured opportunity inventory',
  scoreWeights: { fit: 25, demand: 30, capital: 15, speed: 15, resilience: 15 },
  note: 'Each row combines an authored business archetype, a specific buyer application, and a matched route to market or operating model. The count describes the options to validate. Buyer incidence, market share and success probabilities require independent measurements.',
  economicsNote: 'Dollar inputs and target monthly volumes are planning assumptions. Monthly surplus uses assumed units × (price − variable cost) − fixed overhead. The result excludes launch spend, collection lag, financing, tax and owner-specific cost unless included in inputs.',
};

const marketLabel = {
  inland: 'Inland Empire',
  coastal: 'LA / Orange County',
  phoenix: 'Phoenix Metro',
  remote: 'Remote delivery',
};

const bounded = (value) => Math.min(100, Math.max(0, value));
const roundDollars = (value) => Math.round(value / 25) * 25;

function candidateEconomics(assumption, factors, category) {
  if (!assumption) {
    return {
      unit: category === 'Acquisition' ? 'Transaction' : 'Verified net improvement',
      price: null,
      variable: null,
      fixed: null,
      targetUnits: null,
      breakEvenUnits: null,
      monthlySurplus: null,
    };
  }

  const [, pricing, deliveryCost, overhead, units] = factors;
  const price = roundDollars(assumption.price * pricing);
  const variable = roundDollars(assumption.variable * deliveryCost);
  const fixed = roundDollars(assumption.fixed * overhead);
  const targetUnits = Math.max(1, Math.round(assumption.targetUnits * units));
  const contribution = price - variable;

  return {
    unit: assumption.label,
    price,
    variable,
    fixed,
    targetUnits,
    breakEvenUnits: contribution > 0 ? Math.ceil(fixed / contribution) : null,
    monthlySurplus: targetUnits * contribution - fixed,
  };
}

function makeCandidate(group, item, buyer, application, mode) {
  const base = Math.round(item.launchCash * mode.factors[0] / 100) * 100;
  const scoreParts = {
    fit: bounded(item.fit + buyer.fit),
    demand: bounded(item.demand + buyer.demand),
    capital: bounded(Math.round(100 - 24 * Math.log10(1 + base / 2000))),
    speed: bounded(item.speed + mode.speed),
    resilience: bounded(item.resilience + mode.resilience),
  };
  const score = Math.round(Object.entries(ideaUniverseMethod.scoreWeights)
    .reduce((total, [part, weight]) => total + scoreParts[part] * weight, 0) / 100);
  const aiReadiness = bounded(item.readiness + (mode.markets.includes('remote') ? 3 : 0));
  const buyerKey = buyer.label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const sources = [...group.sources];
  if (!mode.markets.includes('remote')) sources.push(evidence.metro);
  if (group.sources.includes(evidence.cslb) && mode.markets.includes('phoenix')) sources.push(evidence.arizona);

  return {
    id: `${item.key}-${buyerKey}-${mode.key}`,
    title: `${item.title} · ${buyer.label} · ${mode.label}`,
    archetype: item.title,
    variant: mode.label,
    sector: group.sector,
    category: group.category,
    tags: [group.category, mode.label, mode.channel, ...mode.markets.map((market) => marketLabel[market])],
    customer: buyer.label,
    offer: `${application}. ${mode.delivery}`,
    channel: mode.channel,
    geography: mode.markets.map((market) => marketLabel[market]).join(' / '),
    markets: mode.markets,
    launch: {
      low: Math.round(base * 0.64 / 100) * 100,
      base,
      high: Math.round(base * 1.64 / 100) * 100,
      basis: group.category === 'Acquisition'
        ? 'Illustrative transaction funding before confirmed credit, including diligence and working capital. Replace with a deal-specific sources-and-uses schedule.'
        : 'Illustrative opening cash allowance for setup, equipment or implementation, launch activity and buffer. Use actual scope, insurance, labor, supplier quotes and a separate cash schedule.',
    },
    economics: candidateEconomics(item.economics, mode.factors, group.category),
    score,
    scoreParts,
    uncertainty: `High · ${group.unknown}`,
    ai: { readiness: aiReadiness, workflow: item.workflow, checkpoint: item.checkpoint },
    test: `${item.test} ${mode.validity}`,
    kill: item.kill,
    evidence: sources,
  };
}

export const ideaUniverse = groups.flatMap((group) => group.items.flatMap((item) =>
  group.buyers.flatMap((buyer, index) => group.modes.map((mode) =>
    makeCandidate(group, item, buyer, item.applications[index], mode)))));

export function screenedIdeaScenario(idea) {
  const econ = idea.economics;
  if (econ.price == null) return null;
  const reserve = Math.round(idea.launch.base / 5);
  return {
    startup: idea.launch.base - reserve, reserve, fixed: econ.fixed,
    price: econ.price, variable: econ.variable, demand: econ.targetUnits,
    ramp: 5, collection: 1, debt: 0, tax: 0, horizon: 12,
  };
}

const byScore = (a, b) => b.score - a.score || a.launch.base - b.launch.base || a.id.localeCompare(b.id);
const sorters = {
  score: byScore,
  cost: (a, b) => a.launch.base - b.launch.base || byScore(a, b),
  ai: (a, b) => b.ai.readiness - a.ai.readiness || byScore(a, b),
  title: (a, b) => a.title.localeCompare(b.title) || byScore(a, b),
  surplus: (a, b) => {
    if (a.economics.monthlySurplus === null) return b.economics.monthlySurplus === null ? byScore(a, b) : 1;
    if (b.economics.monthlySurplus === null) return -1;
    return b.economics.monthlySurplus - a.economics.monthlySurplus || byScore(a, b);
  },
};

function active(value) {
  const label = String(value ?? '').trim().toLowerCase();
  return label !== '' && label !== 'all' && label !== 'any' && label !== 'all sectors' && label !== 'all categories' && label !== 'all markets';
}

export function screenIdeas(ideas = ideaUniverse, filters = {}) {
  const { query = '', sector, category, budget, minAi, sort = 'score', location } = filters;
  const terms = String(query).toLowerCase().split(/\s+/).filter(Boolean);
  const cashLimit = active(budget) && Number.isFinite(Number(budget)) ? Number(budget) : Infinity;
  const aiMinimum = active(minAi) && Number.isFinite(Number(minAi)) ? Number(minAi) : 0;

  const matches = ideas.filter((idea) => {
    if (active(sector) && idea.sector !== sector) return false;
    if (active(category) && idea.category !== category) return false;
    if (active(location) && !idea.markets.includes(location)) return false;
    if (idea.launch.base > cashLimit || idea.ai.readiness < aiMinimum) return false;
    const searchable = `${idea.title} ${idea.sector} ${idea.offer} ${idea.ai.workflow} ${idea.tags.join(' ')}`.toLowerCase();
    return terms.every((term) => searchable.includes(term));
  });

  return matches.sort(Object.hasOwn(sorters, sort) ? sorters[sort] : byScore);
}
