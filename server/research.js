import { randomUUID, timingSafeEqual } from 'node:crypto';
import { EDITION_CUTOFF, FIRST_TREASURY_DATE, getTreasuryObservation, isCalendarDate, treasuryCutoff } from './treasury.js';

export const RESEARCH_SCHEDULE = '0 23 * * *';

const EDITION_SOURCES = [
  { title: 'Census 2023 AIES first release', url: 'https://www.census.gov/newsroom/press-releases/2026/main-release-of-aies-data.html' },
  { title: 'BEA Q3 2025 release archive', url: 'https://www.bea.gov/sites/default/files/2026-01/gdp3q25-updated.pdf' },
];

const TAX_SOURCES = [
  { title: 'IRS Newsroom', url: 'https://www.irs.gov/newsroom' },
  { title: 'California FTB Newsroom', url: 'https://www.ftb.ca.gov/about-ftb/newsroom/index.html' },
];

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
  try {
    const response = await fetch(source.url, { method: 'HEAD', redirect: 'error', signal });
    return { ...source, status: response.ok ? 'reachable' : 'unavailable', httpStatus: response.status, checkedAt: new Date().toISOString() };
  } catch {
    return { ...source, status: signal.aborted ? 'timeout' : 'unavailable', httpStatus: null, checkedAt: new Date().toISOString() };
  }
}

async function researchTreasury(requestedDate) {
  const agent = { id: 'treasury', title: 'Treasury market data' };
  const signal = AbortSignal.timeout(8000);
  try {
    const observation = await getTreasuryObservation(requestedDate, signal);
    if (observation) {
      return {
        ...agent,
        status: 'observed',
        summary: 'Retrieved four official Treasury par yields. The runtime observation is separate from the original edition, and the source can publish on business days only.',
        source: observation.source,
        observation,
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
  const [treasury, evidence, taxEvidence] = await Promise.all([
    researchTreasury(treasuryRequestedDate),
    Promise.all(EDITION_SOURCES.map(checkSource)),
    Promise.all(TAX_SOURCES.map(checkSource)),
  ]);
  const sourcesReachable = evidence.every((item) => item.status === 'reachable');
  const taxSourcesReachable = taxEvidence.every((item) => item.status === 'reachable');
  const { deployment, schedule } = getServiceStatus();
  const observedAt = new Date().toISOString();
  return {
    receiptId: randomUUID(),
    editionCutoff: EDITION_CUTOFF,
    runtimeObservationDate,
    treasuryRequestedDate,
    observedAt,
    trigger,
    deployment,
    schedule,
    status: treasury.status === 'observed' && sourcesReachable && taxSourcesReachable ? 'completed' : 'partial',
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
        durationMs: Date.parse(observedAt) - startedAt.getTime(),
      },
    ],
  };
}
