import React, { useEffect, useState } from 'react';
import { ResearchMast } from './expansion.jsx';

export function usePublishedResearch() {
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function refresh() {
    setLoading(true);
    setError('');
    try {
      const endpoint = import.meta.env.BASE_URL === '/' ? '/api/research' : `${import.meta.env.BASE_URL}research/latest.json`;
      const response = await fetch(endpoint, { cache: 'no-cache', signal: AbortSignal.timeout(14000) });
      if (!response.ok) throw new Error(`Research receipt returned HTTP ${response.status}.`);
      const report = await response.json();
      if (!report.observedAt || !Array.isArray(report.agents)) throw new Error('Research receipt is incomplete.');
      const observation = report.agents.find(({ id }) => id === 'treasury')?.observation;
      const next = { ...report, treasury: observation ?? null };
      setReceipt(next);
      return next;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Research receipt is unavailable.');
      return null;
    } finally {
      setLoading(false);
    }
  }

  return { receipt, error, loading, refresh };
}

const labels = { observed: 'Observed', checked: 'Checked', 'review-required': 'Review required', unavailable: 'Unavailable' };

export function ResearchOperations({ research }) {
  const { receipt, error, loading, refresh } = research;
  useEffect(() => { if (!receipt) void refresh(); }, []);
  return <>
    <ResearchMast title="Research Updates" theme="operators">Inspect the latest source checks, scheduled data refreshes and items awaiting review.</ResearchMast>
    <section className="panel detail"><div className="section-heading"><div><h2>Published run</h2><p>{receipt ? `${receipt.status} · ${receipt.observedAt} · ${receipt.trigger}` : 'No run loaded.'}</p></div><button className="secondary" disabled={loading} onClick={refresh}>{loading ? 'Loading…' : 'Reload run'}</button></div>
      {error && <p className="amber" role="status">{error}</p>}
      {receipt && <div className="card-grid"><p>Edition cutoff {receipt.editionCutoff}. Treasury request {receipt.treasuryRequestedDate ?? receipt.runtimeObservationDate}. Observation {receipt.treasury?.date ?? 'unavailable'}.</p><p>Schedule {receipt.schedule?.expression ?? 'unavailable'} {receipt.schedule?.timezone}. {receipt.schedule?.history}</p></div>}
    </section>
    <div className="card-grid">{receipt?.agents.map((agent) => <article className="panel detail" key={agent.id}><div className="item-kind">{labels[agent.status] ?? agent.status}</div><h2>{agent.title}</h2><p>{agent.summary}</p>{agent.observation && <p>3-month {agent.observation.threeMonth.toFixed(2)}% · 10-year {agent.observation.tenYear.toFixed(2)}% · {agent.observation.date}</p>}{agent.source && <a href={agent.source} target="_blank" rel="noreferrer">Official observation</a>}{agent.evidence?.length > 0 && <ul>{agent.evidence.map((item) => <li key={item.url}><a href={item.url} target="_blank" rel="noreferrer">{item.title}</a> · {item.status}</li>)}</ul>}</article>)}</div>
    <p className="panel detail subtle">Scheduled jobs retrieve public data, check source reachability, and run release tests. Tax eligibility, new recommendations, and code changes go through review. A reachable source link alone does not establish that its content is current.</p>
  </>;
}
