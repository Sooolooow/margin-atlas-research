import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ResearchMast } from './expansion.jsx';

export function usePublishedResearch() {
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const pending = useRef(null);

  const refresh = useCallback(() => {
    if (pending.current) return pending.current;
    setLoading(true);
    setError('');
    pending.current = (async () => {
      try {
        const endpoint = import.meta.env.BASE_URL === '/' ? '/api/research' : `${import.meta.env.BASE_URL}research/latest.json`;
        const response = await fetch(endpoint, { cache: 'no-cache', signal: AbortSignal.timeout(14000) });
        if (!response.ok) throw new Error(`Research receipt returned HTTP ${response.status}.`);
        const report = await response.json();
        if (!Number.isFinite(Date.parse(report.observedAt)) || !Array.isArray(report.agents)) throw new Error('Research receipt is incomplete.');
        const observation = report.agents.find((agent) => agent?.id === 'treasury')?.observation;
        const validTreasury = observation && ['threeMonth', 'sixMonth', 'oneYear', 'tenYear'].every((key) => Number.isFinite(observation[key]));
        const next = { ...report, treasury: validTreasury ? observation : null };
        setReceipt(next);
        return next;
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Research receipt is unavailable.');
        return null;
      } finally {
        pending.current = null;
        setLoading(false);
      }
    })();
    return pending.current;
  }, []);

  return { receipt, error, loading, refresh };
}

const labels = { observed: 'Observed', checked: 'Checked', 'review-required': 'Review required', unavailable: 'Unavailable', stale: 'Outside freshness window' };
const failures = {
  'release-vintage-unverified': 'A dated release has not been verified for this historical cutoff.',
  'http-error': 'The publisher did not return a successful response.',
  'unexpected-content': 'The publisher returned a different file type than expected.',
  'no-bounded-observation': 'The feed returned no numeric observation within the requested dates.',
  timeout: 'The publisher did not respond within six seconds.',
  'transport-error': 'The connection to the publisher failed.',
  'schema-error': 'The returned data did not match the verified format.',
};

function utc(timestamp) {
  return Number.isFinite(Date.parse(timestamp)) ? `${new Date(timestamp).toISOString().slice(0, 16).replace('T', ' ')} UTC` : 'Unavailable';
}

function formatData(value, unit) {
  if (!Number.isFinite(value)) return 'Unavailable';
  if (unit === 'percent') return `${value.toFixed(2)}%`;
  if (unit === 'USD/gallon') return `$${value.toFixed(3)} / gal`;
  return `${value.toFixed(3)} index points`;
}

function DatasetCard({ dataset }) {
  const { observation, retained, unit } = dataset;
  const comparison = observation?.comparison;
  const prefix = comparison?.change > 0 ? '+' : '';
  const trend = comparison && Number.isFinite(comparison.change) ? `${prefix}${comparison.change.toFixed(2)} ${comparison.unit} vs. ${comparison.date}` : null;
  return <article className="panel detail">
    <div className="item-kind">{labels[dataset.status] ?? dataset.status} · {dataset.period}</div>
    <h3>{dataset.title}</h3>
    {observation ? <><strong className="signal-value">{formatData(observation.value, unit)}</strong>
      <p>Observation {observation.date} · {observation.freshness?.ageDays ?? '?'} days before cutoff</p>
      {trend ? <p>{trend}</p> : dataset.id === 'cpi-u' && <p>{observation.comparisonUnavailableReason === 'lapse-in-appropriations' ? 'BLS reports a lapse in appropriations for the year-ago month.' : 'Year-ago comparison unavailable for this month.'}</p>}</> :
      <p className="amber">{failures[dataset.reason] ?? 'No observation returned.'}{dataset.httpStatus ? ` HTTP ${dataset.httpStatus}.` : ''}</p>}
    {retained && <p className="subtle">Retained observation {retained.observation.date} · {formatData(retained.observation.value, unit)} · {retained.freshness?.state} at run date.</p>}
    <p>{dataset.guidance}</p>
    <p><a href={dataset.source} target="_blank" rel="noreferrer">{dataset.publisher}</a>{dataset.dataUrl && dataset.dataUrl !== dataset.source && <> · <a href={dataset.dataUrl} target="_blank" rel="noreferrer">Raw response</a></>}</p>
    <details><summary>Dates and method</summary><p>Method {dataset.method}. Requested {dataset.requestedDate}. Checked {utc(dataset.checkedAt)}.</p>
      {observation && <p>{observation.publicationBasis} Retrieved {utc(observation.retrievedAt)}. Freshness window {observation.freshness?.maxAgeDays} days.</p>}
      {observation?.releaseSource && <a href={observation.releaseSource} target="_blank" rel="noreferrer">Archived release {observation.releaseDate}</a>}
    </details>
  </article>;
}

export function ResearchOperations({ research }) {
  const { receipt, error, loading, refresh } = research;
  useEffect(() => { if (!receipt) void refresh(); }, [receipt, refresh]);
  const metrics = receipt?.metrics;
  const late = receipt && Date.now() - Date.parse(receipt.observedAt) > 36 * 60 * 60 * 1000;
  return <>
    <ResearchMast title="Research Updates" theme="operators">Check operating inputs, observation dates, and evidence that needs review.</ResearchMast>
    <section className="panel detail"><div className="section-heading"><div><h2>Run receipt</h2><p>{receipt ? `${receipt.status === 'partial' ? 'Partial coverage' : 'Checks completed'} · ${utc(receipt.observedAt)}` : 'No run loaded.'}</p></div><button className="secondary" disabled={loading} onClick={refresh}>{loading ? 'Loading…' : 'Reload run'}</button></div>
      {error && <p className="amber" role="status">{error}</p>}
      {late && <p className="amber" role="status">This receipt is more than 36 hours old according to this device.</p>}
      {receipt && <div className="card-grid"><p>Edition cutoff {receipt.editionCutoff}. Run evidence cutoff {receipt.evidenceCutoff ?? receipt.treasuryRequestedDate}. Runtime date {receipt.runtimeObservationDate} UTC.</p><p>{receipt.schedule?.provider ?? 'Schedule'} · {receipt.schedule?.state?.replaceAll('-', ' ') ?? 'unknown'}. {receipt.schedule?.expression && <>Schedule <code>{receipt.schedule.expression}</code> {receipt.schedule?.timezone}.</>}</p></div>}
      {receipt && <details><summary>Execution and publication</summary><p>Trigger {receipt.trigger}. Stage {receipt.deployment?.stage ?? 'unknown'}. {receipt.deployment?.commit && <>Source commit <code>{receipt.deployment.commit.slice(0, 12)}</code>.</>}</p>
        {receipt.publication && <p>{receipt.publication.stage.replaceAll('-', ' ')} · Prior receipt {receipt.publication.priorReceipt} · {receipt.publication.retainedFeeds} retained feeds.{receipt.publication.workflowRun && <> <a href={receipt.publication.workflowRun} target="_blank" rel="noreferrer">Workflow run</a></>}</p>}
      </details>}
    </section>
    {metrics && <div className="metric-grid">
      <div className="metric"><span>Fresh data feeds</span><strong className="mint">{metrics.fresh} / {metrics.feeds}</strong><small>At the run evidence cutoff</small></div>
      <div className="metric"><span>Delayed or failed feeds</span><strong className={metrics.stale + metrics.unavailable ? 'amber' : 'mint'}>{metrics.stale + metrics.unavailable}</strong><small>{metrics.stale} outside window · {metrics.unavailable} unavailable</small></div>
      <div className="metric"><span>Reachable reference links</span><strong>{metrics.linksReachable} / {metrics.links}</strong><small>Link checks only</small></div>
      <div className="metric"><span>Human review queues</span><strong className="amber">{metrics.reviewQueues}</strong><small>Tax or source review</small></div>
    </div>}
    {receipt?.datasets?.length > 0 && <section><h2>Market and operating inputs</h2><div className="card-grid">{receipt.datasets.map((dataset) => <DatasetCard dataset={dataset} key={dataset.id} />)}</div></section>}
    <div className="card-grid">{receipt?.agents.map((agent) => <article className="panel detail" key={agent.id}>
      <div className="item-kind">{labels[agent.status] ?? agent.status}</div><h2>{agent.title}</h2><p>{agent.summary}</p>
      {agent.id === 'treasury' && receipt.treasury && <p>3-month {receipt.treasury.threeMonth.toFixed(2)}% · 10-year {receipt.treasury.tenYear.toFixed(2)}% · {receipt.treasury.date}</p>}
      {agent.retention && <p>Retained from a prior receipt. This run observed {agent.runObservation?.date ?? 'no Treasury value'}.</p>}
      {agent.source && <a href={agent.source} target="_blank" rel="noreferrer">Official observation</a>}
      {agent.evidence?.length > 0 && <ul>{agent.evidence.map((item) => <li key={item.url}><a href={item.url} target="_blank" rel="noreferrer">{item.title}</a> · {item.status}{item.httpStatus && ` · HTTP ${item.httpStatus}`}</li>)}</ul>}
      {Number.isFinite(agent.durationMs) && <p>Elapsed {(agent.durationMs / 1000).toFixed(1)} seconds.</p>}
    </article>)}</div>
  </>;
}
