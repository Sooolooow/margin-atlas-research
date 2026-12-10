import { randomUUID, timingSafeEqual } from 'node:crypto';
import { EDITION_CUTOFF, FIRST_TREASURY_DATE, getTreasuryObservation, isCalendarDate, treasuryCutoff } from './treasury.js';

export const RESEARCH_SCHEDULE = '0 23 * * *';
export const RESEARCH_SCHEMA_VERSION = 2;
const DAY_MS = 86_400_000;

const EDITION_SOURCES = [
  { title: 'Census 2023 AIES first release', url: 'https://www.census.gov/newsroom/press-releases/2026/main-release-of-aies-data.html' },
  { title: 'BEA Q3 2025 release archive', url: 'https://www.bea.gov/sites/default/files/2026-01/gdp3q25-updated.pdf' },
];

const TAX_SOURCES = [
  { title: 'IRS Newsroom', url: 'https://www.irs.gov/newsroom' },
  { title: 'California FTB Newsroom', url: 'https://www.ftb.ca.gov/about-ftb/newsroom/index.html' },
];

const FED_ORIGIN = 'https://markets.newyorkfed.org';
const NEW_YORK_FED_SOURCE = 'https://www.newyorkfed.org/markets/reference-rates';
const DIESEL_SOURCE = 'https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=EMD_EPD2D_PTE_SCA_DPG&f=W';
const CPI_SOURCE = 'https://www.bls.gov/cpi/';
const CPI_API = 'https://api.bls.gov/publicAPI/v1/timeseries/data/CUUR0000SA0';
const JANUARY_CPI_RELEASE = 'https://www.bls.gov/news.release/archives/cpi_02132026.htm';
const DATASETS = [
  {
    id: 'effr', title: 'Effective federal funds rate', publisher: 'Federal Reserve Bank of New York',
    source: `${NEW_YORK_FED_SOURCE}/effr`, method: 'JSON data', period: 'Business days', maxAgeDays: 5, unit: 'percent',
    guidance: 'Compare the benchmark with an actual lender quote before changing borrowing assumptions.',
  },
  {
    id: 'sofr', title: 'Secured Overnight Financing Rate', publisher: 'Federal Reserve Bank of New York',
    source: `${NEW_YORK_FED_SOURCE}/sofr`, method: 'JSON data', period: 'Business days', maxAgeDays: 5, unit: 'percent',
    guidance: 'For a SOFR-linked quote, model the contractual spread, reset timing and rate floor separately.',
  },
  {
    id: 'california-diesel', title: 'California retail diesel', publisher: 'U.S. Energy Information Administration',
    source: DIESEL_SOURCE, method: 'Published data table', period: 'Weekly', maxAgeDays: 14, unit: 'USD/gallon',
    guidance: 'Update freight and field-service assumptions only after checking actual gallons and route-level prices.',
  },
  {
    id: 'cpi-u', title: 'U.S. CPI-U, all items', publisher: 'U.S. Bureau of Labor Statistics',
    source: CPI_SOURCE, method: 'JSON data', period: 'Monthly', maxAgeDays: 65, unit: 'index',
    guidance: 'Use actual material, payroll and rent quotes to evaluate a bid. CPI tracks broad consumer prices.',
  },
];

function offsetDate(date, days) {
  return new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);
}

function freshThrough(date, requestedDate, maxAgeDays) {
  const ageDays = (Date.parse(requestedDate) - Date.parse(date)) / DAY_MS;
  return { ageDays, maxAgeDays, state: ageDays <= maxAgeDays ? 'fresh' : 'stale' };
}

function reusableObservation(observation, report) {
  return isCalendarDate(observation?.date) && observation.date <= report.runtimeObservationDate &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(observation.retrievedAt ?? '') &&
    Number.isFinite(Date.parse(observation.retrievedAt)) && Date.parse(observation.retrievedAt) <= Date.parse(report.observedAt);
}

export function retainMarketEvidence(report, previous) {
  if (previous?.editionCutoff !== report.editionCutoff || !Array.isArray(previous.agents)) return 0;
  let retained = 0;
  const treasury = report.agents.find(({ id }) => id === 'treasury');
  const previousTreasuryAgent = previous.agents.find((agent) => agent?.id === 'treasury');
  const priorTreasury = previousTreasuryAgent?.observation;
  if (treasury && reusableObservation(priorTreasury, report) && priorTreasury.date > (treasury.observation?.date ?? '') &&
      typeof priorTreasury.source === 'string' && priorTreasury.source.startsWith('https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?') &&
      ['threeMonth', 'sixMonth', 'oneYear', 'tenYear'].every((key) => Number.isFinite(priorTreasury[key]))) {
    treasury.runObservation = treasury.observation ?? null;
    const { date, requestedDate, source, retrievedAt, threeMonth, sixMonth, oneYear, tenYear } = priorTreasury;
    treasury.observation = { date, requestedDate, source, retrievedAt, threeMonth, sixMonth, oneYear, tenYear };
    treasury.source = priorTreasury.source;
    treasury.retention = {
      fromReceipt: previousTreasuryAgent.retention?.fromReceipt ?? previous.receiptId,
      freshness: freshThrough(priorTreasury.date, report.runtimeObservationDate, 5),
    };
    retained += 1;
  }

  const priorDatasets = Array.isArray(previous.datasets) ? previous.datasets : [];
  for (const dataset of report.datasets) {
    const prior = priorDatasets.find((item) => item?.id === dataset.id && item.source === dataset.source);
    const candidate = [prior?.observation, prior?.retained?.observation]
      .filter((item) => reusableObservation(item, report) && Number.isFinite(item.value))
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    if (!candidate || candidate.date <= (dataset.observation?.date ?? '')) continue;
    dataset.retained = {
      fromReceipt: candidate === prior.retained?.observation ? prior.retained.fromReceipt : previous.receiptId,
      observation: { date: candidate.date, value: candidate.value, retrievedAt: candidate.retrievedAt },
      freshness: freshThrough(candidate.date, report.runtimeObservationDate, dataset.maxAgeDays),
    };
    retained += 1;
  }
  return retained;
}

function numeric(raw) {
  if (typeof raw !== 'number' && (typeof raw !== 'string' || !/^-?\d+(?:\.\d+)?$/.test(raw))) return NaN;
  return Number(raw);
}

function orderedRows(rows, requestedDate) {
  return [...new Map(rows.filter(({ date, value }) => isCalendarDate(date) && date <= requestedDate && Number.isFinite(value))
    .map((row) => [row.date, row])).values()].sort((a, b) => b.date.localeCompare(a.date));
}

function fedRows(payload, type) {
  if (!Array.isArray(payload?.refRates)) throw new Error('Invalid reference rate schema');
  return payload.refRates.filter((row) => row?.type === type).map((row) => ({
    date: row.effectiveDate, value: numeric(row.percentRate),
  }));
}

function dieselRows(html) {
  if (!/Weekly California No 2 Diesel Retail Prices/i.test(html)) throw new Error('California price table missing');
  const rows = [];
  for (const [, year, cells] of html.matchAll(/<td class='B6'>(?:&nbsp;)*(\d{4})-[A-Za-z]{3}<\/td>([\s\S]*?)<\/tr>/gi)) {
    for (const [, month, day, price] of cells.matchAll(/<td class='B5'>(\d{2})\/(\d{2})(?:&nbsp;)*<\/td>\s*<td class='B3'>(\d+\.\d+)(?:&nbsp;)*<\/td>/gi)) {
      rows.push({ date: `${year}-${month}-${day}`, value: numeric(price) });
    }
  }
  if (!rows.length) throw new Error('California price rows missing');
  return rows;
}

function cpiRows(payload) {
  const series = payload?.Results?.series?.find((item) => item?.seriesID === 'CUUR0000SA0');
  if (payload?.status !== 'REQUEST_SUCCEEDED' || !Array.isArray(series?.data)) throw new Error('Invalid CPI schema');
  return series.data.filter((row) => /^\d{4}$/.test(row?.year) && /^M(0[1-9]|1[0-2])$/.test(row?.period)).map((row) => ({
    date: new Date(Date.UTC(Number(row.year), Number(row.period.slice(1)), 0)).toISOString().slice(0, 10),
    value: numeric(row.value),
    unavailableReason: row.footnotes?.some(({ code }) => code === 'X') ? 'lapse-in-appropriations' : null,
  }));
}

async function readDataset(dataset, requestedDate, runtimeDate) {
  const checkedAt = new Date().toISOString();
  const signal = AbortSignal.timeout(6000);
  const attempt = { ...dataset, requestedDate, checkedAt };
  const isCpi = dataset.id === 'cpi-u';
  const isDiesel = dataset.id === 'california-diesel';
  const editionCpi = isCpi && requestedDate === EDITION_CUTOFF;
  if (isCpi && !editionCpi && requestedDate !== runtimeDate) {
    return { ...attempt, status: 'unavailable', reason: 'release-vintage-unverified' };
  }

  let observationCutoff = requestedDate;
  let dataUrl = DIESEL_SOURCE;
  if (isCpi) {
    const year = Number(requestedDate.slice(0, 4));
    dataUrl = `${CPI_API}?startyear=${year - 1}&endyear=${year}`;
    if (editionCpi) observationCutoff = '2026-01-31';
  } else if (!isDiesel) {
    // The New York Fed publishes the reference rate after the effective date.
    observationCutoff = offsetDate(requestedDate, -1);
    const lane = dataset.id === 'sofr' ? 'secured/sofr' : 'unsecured/effr';
    dataUrl = `${FED_ORIGIN}/api/rates/${lane}/search.json?startDate=${offsetDate(requestedDate, -30)}&endDate=${observationCutoff}`;
  }

  try {
    const response = await fetch(dataUrl, { redirect: 'error', signal });
    if (!response.ok) {
      await response.body?.cancel();
      return { ...attempt, dataUrl, status: 'unavailable', reason: 'http-error', httpStatus: response.status };
    }
    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes(isDiesel ? 'text/html' : 'application/json')) {
      await response.body?.cancel();
      return { ...attempt, dataUrl, status: 'unavailable', reason: 'unexpected-content', httpStatus: response.status };
    }
    const payload = isDiesel ? await response.text() : await response.json();
    const parsed = isDiesel ? dieselRows(payload) : isCpi ? cpiRows(payload) : fedRows(payload, dataset.id.toUpperCase());
    const rows = orderedRows(parsed, observationCutoff);
    const latest = rows[0];
    if (!latest) return { ...attempt, dataUrl, status: 'unavailable', reason: 'no-bounded-observation', httpStatus: response.status };
    const previous = isCpi ? parsed.find(({ date }) => Number(date.slice(0, 4)) === Number(latest.date.slice(0, 4)) - 1 && date.slice(5, 7) === latest.date.slice(5, 7)) : rows[1];
    const freshness = freshThrough(latest.date, requestedDate, dataset.maxAgeDays);
    const comparison = previous && Number.isFinite(previous.value) && (!isCpi || previous.value > 0) ? {
      date: previous.date, value: previous.value,
      change: isCpi ? 100 * (latest.value / previous.value - 1) : latest.value - previous.value,
      unit: isCpi ? 'percent year over year' : isDiesel ? dataset.unit : 'percentage points',
    } : null;
    return {
      ...attempt, dataUrl, httpStatus: response.status,
      status: freshness.state === 'stale' ? 'stale' : 'observed',
      observation: {
        date: latest.date, value: latest.value, comparison, comparisonUnavailableReason: previous?.unavailableReason ?? null,
        retrievedAt: new Date().toISOString(), freshness,
        releaseDate: editionCpi ? '2026-02-13' : null,
        releaseSource: editionCpi ? JANUARY_CPI_RELEASE : null,
        publicationBasis: editionCpi ? 'Archived release available by the edition cutoff.' :
          isCpi ? 'Public API availability observed at retrieval. The API does not provide publication dates.' :
            isDiesel ? 'Source reports dates of weekly pump observations. Publication timestamps are unavailable in this table.' :
              'Effective date precedes the requested date according to the provider’s next-business-day release schedule.',
      },
    };
  } catch (error) {
    const reason = signal.aborted ? 'timeout' : error instanceof TypeError ? 'transport-error' : 'schema-error';
    return { ...attempt, dataUrl, status: 'unavailable', reason };
  }
}

function cronSecret() {
  const secret = process.env.CRON_SECRET;
  return typeof secret === 'string' && /^[\x21-\x7e]{16,}$/.test(secret) ? secret : null;
}

export function isAuthorizedCron(authorization) {
  const secret = cronSecret();
  if (!secret || typeof authorization !== 'string') return false;
  const provided = Buffer.from(authorization);
  const expected = Buffer.from(`Bearer ${secret}`);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

function getDeployment() {
  const onGitHubActions = process.env.GITHUB_ACTIONS === 'true';
  const vercelStage = process.env.VERCEL_ENV;
  const stage = ['production', 'preview'].includes(vercelStage) ? vercelStage : 'local';
  const commit = onGitHubActions ? process.env.GITHUB_SHA : process.env.VERCEL_GIT_COMMIT_SHA;
  return {
    stage: onGitHubActions ? 'github-actions' : stage,
    commit: /^[a-f0-9]{40}$/i.test(commit ?? '') ? commit : null,
  };
}

export function getServiceStatus() {
  const deployment = getDeployment();
  const schedule = deployment.stage === 'github-actions' ? {
    provider: 'GitHub Actions', expression: null, timezone: 'UTC', state: 'workflow-run', history: 'Workflow run logs',
  } : {
    provider: 'Vercel',
    expression: RESEARCH_SCHEDULE,
    timezone: 'UTC',
    state: deployment.stage !== 'production' ? 'local-or-preview' : cronSecret() ? 'configured-unverified' : 'secret-required',
    history: 'Vercel function logs when run on Vercel',
  };
  return {
    service: 'margin-atlas',
    editionCutoff: EDITION_CUTOFF,
    treasuryRequestCutoff: treasuryCutoff(),
    deployment,
    schedule,
  };
}

async function checkSource(source) {
  const signal = AbortSignal.timeout(4500);
  const evidence = { ...source, method: 'HEAD reachability' };
  try {
    const response = await fetch(source.url, { method: 'HEAD', redirect: 'error', signal });
    return { ...evidence, status: response.ok ? 'reachable' : 'unavailable', httpStatus: response.status, checkedAt: new Date().toISOString() };
  } catch {
    return { ...evidence, status: signal.aborted ? 'timeout' : 'unavailable', httpStatus: null, checkedAt: new Date().toISOString() };
  }
}

async function researchTreasury(requestedDate) {
  const agent = { id: 'treasury', title: 'Treasury market data' };
  const signal = AbortSignal.timeout(8000);
  try {
    const observation = await getTreasuryObservation(requestedDate, signal);
    if (observation) {
      const freshness = freshThrough(observation.date, requestedDate, 5);
      return {
        ...agent,
        status: freshness.state === 'stale' ? 'stale' : 'observed',
        summary: 'Retrieved four official Treasury par yields. This feed publishes on business days.',
        source: observation.source,
        observation,
        freshness,
      };
    }
  } catch {
    // The report preserves each job’s state when an upstream feed is unreachable.
  }
  return {
    ...agent,
    status: 'unavailable',
    summary: signal.aborted ? 'The Treasury feed timed out.' : 'A complete Treasury observation could not be read.',
  };
}

export async function runResearch(trigger, { requestedDate } = {}) {
  const startedAt = new Date();
  const runtimeObservationDate = startedAt.toISOString().slice(0, 10);
  const treasuryRequestedDate = requestedDate === undefined ? runtimeObservationDate : requestedDate;
  if (!isCalendarDate(treasuryRequestedDate) || treasuryRequestedDate < FIRST_TREASURY_DATE || treasuryRequestedDate > runtimeObservationDate) {
    throw new RangeError(`Treasury research dates must be between ${FIRST_TREASURY_DATE} and ${runtimeObservationDate}.`);
  }
  const [treasury, datasets, evidence, taxEvidence] = await Promise.all([
    researchTreasury(treasuryRequestedDate),
    Promise.all(DATASETS.map((dataset) => readDataset(dataset, treasuryRequestedDate, runtimeObservationDate))),
    Promise.all(EDITION_SOURCES.map(checkSource)),
    Promise.all(TAX_SOURCES.map(checkSource)),
  ]);
  const feeds = [treasury, ...datasets];
  const links = [...evidence, ...taxEvidence];
  const sourcesReachable = evidence.every((item) => item.status === 'reachable');
  const { deployment, schedule } = getServiceStatus();
  const observedAt = new Date().toISOString();
  const metrics = {
    feeds: feeds.length,
    fresh: feeds.filter(({ status }) => status === 'observed').length,
    stale: feeds.filter(({ status }) => status === 'stale').length,
    unavailable: feeds.filter(({ status }) => status === 'unavailable').length,
    links: links.length,
    linksReachable: links.filter(({ status }) => status === 'reachable').length,
    reviewQueues: sourcesReachable ? 1 : 2,
    durationMs: Date.parse(observedAt) - startedAt.getTime(),
  };
  return {
    schemaVersion: RESEARCH_SCHEMA_VERSION,
    receiptId: randomUUID(),
    editionCutoff: EDITION_CUTOFF,
    runtimeObservationDate,
    evidenceCutoff: treasuryRequestedDate,
    evidenceMode: treasuryRequestedDate === EDITION_CUTOFF ? 'edition' : treasuryRequestedDate === runtimeObservationDate ? 'runtime' : 'historical',
    treasuryRequestedDate,
    startedAt: startedAt.toISOString(),
    observedAt,
    trigger,
    deployment,
    schedule,
    status: metrics.fresh === metrics.feeds && metrics.linksReachable === metrics.links ? 'completed' : 'partial',
    metrics,
    datasets,
    agents: [
      treasury,
      {
        id: 'sources', title: 'Source hygiene', status: sourcesReachable ? 'checked' : 'review-required',
        summary: 'Checked access to approved edition links. A reachable link confirms access only. Content and source replacements require human review.',
        evidence,
      },
      {
        id: 'tax-review', title: 'Tax evidence review', status: 'review-required',
        summary: 'Checked IRS and California FTB public newsrooms. Tax rule changes, effective dates, and eligibility require review before publication.',
        evidence: taxEvidence,
      },
      {
        id: 'diagnostics', title: 'Run diagnostics', status: 'checked',
        summary: 'Executed deterministic public-source checks. The original edition and rated opportunities retain their reviewed evidence. The caller can publish or store this receipt.',
        durationMs: metrics.durationMs,
      },
    ],
  };
}
