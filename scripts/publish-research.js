import { mkdir, writeFile } from 'node:fs/promises';
import { EDITION_CUTOFF } from '../server/treasury.js';
import { RESEARCH_SCHEDULE, retainMarketEvidence, runResearch } from '../server/research.js';

const PUBLISHED_RECEIPT = 'https://sooolooow.github.io/margin-atlas-research/research/latest.json';
const event = process.env.GITHUB_EVENT_NAME ?? 'local';
const scheduled = event === 'schedule';
const inWorkflow = process.env.GITHUB_ACTIONS === 'true';
const report = await runResearch(scheduled ? 'scheduled' : 'release-verification', scheduled ? undefined : { requestedDate: EDITION_CUTOFF });
const treasury = report.agents.find(({ id }) => id === 'treasury');

if (treasury?.observation?.date > report.evidenceCutoff || report.datasets.some(({ observation }) => observation?.date > report.evidenceCutoff)) {
  throw new Error('A new run observation exceeds the permitted cutoff. The last published site remains available.');
}
if (scheduled && !treasury?.observation) throw new Error('Treasury retrieval failed. The last published site remains available.');

report.publication = { stage: inWorkflow ? 'artifact-prepared' : 'local-artifact', retainedFeeds: 0, priorReceipt: 'not-checked' };
if (inWorkflow) {
  try {
    const response = await fetch(PUBLISHED_RECEIPT, { redirect: 'error', signal: AbortSignal.timeout(5000) });
    const previous = response.ok ? await response.json() : null;
    if (previous?.editionCutoff === report.editionCutoff) {
      report.publication.priorReceipt = 'available';
      report.publication.retainedFeeds = retainMarketEvidence(report, previous);
    } else {
      report.publication.priorReceipt = 'unavailable';
    }
  } catch {
    report.publication.priorReceipt = 'unavailable';
  }
  report.schedule = {
    provider: 'GitHub Actions', expression: RESEARCH_SCHEDULE, timezone: 'UTC',
    state: scheduled ? 'scheduled-run-observed' : 'configured',
    history: 'Workflow logs and the most recently published receipt.',
  };
  const runId = process.env.GITHUB_RUN_ID;
  if (/^\d+$/.test(runId ?? '')) report.publication.workflowRun = `https://github.com/Sooolooow/margin-atlas-research/actions/runs/${runId}`;
  report.agents.push({ id: 'release-quality', title: 'Build and regression checks', status: 'checked', summary: 'The workflow regression suite and client build ran before this artifact was prepared.' });
}

await mkdir('dist/research', { recursive: true });
await writeFile('dist/research/latest.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({
  status: report.status, run: report.receiptId, trigger: report.trigger, evidenceCutoff: report.evidenceCutoff,
  treasury: treasury?.observation?.date, metrics: report.metrics, publication: report.publication, commit: report.deployment.commit,
}));
