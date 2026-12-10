import { mkdir, writeFile } from 'node:fs/promises';
import { EDITION_CUTOFF } from '../server/treasury.js';
import { runResearch } from '../server/research.js';

const event = process.env.GITHUB_EVENT_NAME ?? 'local';
const scheduled = event === 'schedule';
const report = await runResearch(scheduled ? 'scheduled' : 'release-verification', {
  requestedDate: scheduled ? new Date().toISOString().slice(0, 10) : EDITION_CUTOFF,
});
const treasury = report.agents.find(({ id }) => id === 'treasury');
if (treasury?.observation?.date > (scheduled ? report.runtimeObservationDate : EDITION_CUTOFF)) {
  throw new Error('Treasury observation exceeds the permitted cutoff. The last published site remains available.');
}
if (scheduled && !treasury?.observation) throw new Error('Treasury retrieval failed. The last published site remains available.');
if (process.env.GITHUB_ACTIONS === 'true') {
  // A code release keeps any newer, already published Treasury observation.
  if (!scheduled) {
    try {
      const response = await fetch('https://sooolooow.github.io/margin-atlas-research/research/latest.json', { redirect: 'error', signal: AbortSignal.timeout(5000) });
      const previous = response.ok ? await response.json() : null;
      const previousObservation = previous?.agents?.find(({ id }) => id === 'treasury')?.observation;
      if (treasury && previousObservation && /^\d{4}-\d{2}-\d{2}$/.test(previousObservation.date) &&
          previousObservation.date <= report.runtimeObservationDate && previousObservation.date > (treasury.observation?.date ?? EDITION_CUTOFF) &&
          new URL(previousObservation.source).origin === 'https://home.treasury.gov' &&
          ['threeMonth', 'sixMonth', 'oneYear', 'tenYear'].every((key) => Number.isFinite(previousObservation[key]))) {
        Object.assign(treasury, { status: 'observed', observation: previousObservation, source: previousObservation.source, summary: 'Preserved a newer official observation from the previously published research run.' });
      }
    } catch {
      console.log('No prior published Treasury observation was available to retain.');
    }
  }
  report.schedule = { expression: '0 23 * * *', timezone: 'UTC', state: scheduled ? 'scheduled-run-observed' : 'configured', history: 'GitHub Actions logs and published run receipts.' };
  report.agents.push({ id: 'release-quality', title: 'Build and regression checks', status: 'checked', summary: 'This workflow published a receipt after the checked-in regression suite and client build passed.' });
}
await mkdir('dist/research', { recursive: true });
await writeFile('dist/research/latest.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ status: report.status, run: report.receiptId, trigger: report.trigger, observation: treasury?.observation?.date, commit: report.deployment.commit }));
