import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, FlaskConical, ShieldCheck } from 'lucide-react';
import { assessRisk, discoveryLinks, evidenceSources, pilotFields, riskChecks, screenPilot, sourceTypes } from './decision-evidence.js';
import './decision-desk.css';

const topics = ['All', 'Business', 'Property', 'Stocks', 'Tax', 'Fraud'];
const decisions = [
  ['Before you commit', 'Fraud checks', ShieldCheck],
  ['Verify the claim', 'Source directory', BookOpen],
  ['Test the business', 'Paid pilot', FlaskConical],
];
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });

export function DecisionEntry({ open }) {
  return <div className="decision-entry" aria-label="Decision tools">
    {decisions.map(([purpose, tool, Icon]) => <button type="button" key={tool} onClick={() => open(tool)}>
      <Icon aria-hidden="true" size={22} /><span><small>{purpose}</small><strong>{tool}</strong></span><ArrowRight aria-hidden="true" size={16} />
    </button>)}
  </div>;
}

function SourceLink({ source, children }) {
  return <a target="_blank" rel="noreferrer" href={source.url}>{children ?? source.name}<ArrowUpRight size={14} aria-hidden="true" /></a>;
}

function Directory() {
  const [topic, setTopic] = useState('All');
  const [type, setType] = useState('All');
  const [filter, setFilter] = useState('');
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const matches = useMemo(() => evidenceSources.filter((source) =>
    (topic === 'All' || source.topic === topic) && (type === 'All' || source.type === type) &&
    filter.trim().toLowerCase().split(/\s+/).every((word) => (source.name + ' ' + source.purpose).toLowerCase().includes(word))
  ), [topic, type, filter]);
  return <>
    <section className="panel detail decision-panel">
      <h2>Search engines and social discovery</h2>
      <p>Use a public topic, ticker, industry or metro. Each selected link sends the search terms to that site. Keep private deal details out of the query.</p>
      <form className="decision-search" onSubmit={(event) => { event.preventDefault(); setQuery(draft.trim()); }}>
        <label>Public search topic<input type="search" maxLength={180} value={draft} onChange={(event) => { setDraft(event.target.value); setQuery(''); }} placeholder="Example: six-unit apartment insurance Phoenix" required /></label>
        <button className="primary" type="submit">Prepare searches</button>
      </form>
      <div aria-live="polite">
        {query && <div className="decision-link-row">{discoveryLinks(query).map((source) => <SourceLink key={source.name} source={source} />)}</div>}
      </div>
    </section>
    <section className="panel detail decision-panel">
      <div className="section-heading"><h2>Source directory</h2><span role="status">{matches.length} of {evidenceSources.length} references</span></div>
      <div className="decision-filters">
        <label>Research area<select value={topic} onChange={(event) => setTopic(event.target.value)}>{topics.map((name) => <option key={name}>{name}</option>)}</select></label>
        <label>Evidence type<select value={type} onChange={(event) => setType(event.target.value)}>{['All', ...sourceTypes].map((name) => <option key={name}>{name}</option>)}</select></label>
        <label>Find a reference<input type="search" value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Try rent, earnings or federal awards" /></label>
      </div>
      {matches.length ? <div className="decision-source-grid">{matches.map((source) => <article className="decision-source" key={source.name}>
        <div>{source.topic}<span>·</span>{source.type}</div><h3><SourceLink source={source} /></h3><p>{source.purpose}</p>
      </article>)}</div> : <p className="empty-state">No matches. Try clearing a filter.</p>}
    </section>
  </>;
}

const outcome = {
  pause: ['Pause the transaction', 'Resolve the critical warning signs with an independent source before sending money, releasing access, or signing.'],
  review: ['Resolve open discrepancies', 'Trace each flagged item to primary evidence before acting on it.'],
  incomplete: ['Checks remain open', 'Review the unknown items. A missing answer leaves that issue unresolved.'],
  reviewed: ['Checklist reviewed', 'Your answers record the checks you made. Complete the independent verification required for the deal.'],
};

function FraudChecks() {
  const [scope, setScope] = useState('All');
  const [answers, setAnswers] = useState({});
  const [sent, setSent] = useState(false);
  const result = assessRisk(answers, scope);
  const [title, description] = outcome[result.level];
  return <section className="panel detail decision-panel">
    <div className="section-heading"><h2>Fraud warning checks</h2><span className="subtle">Session only</span></div>
    <p>Record warning signs without entering names, account details or documents. The checklist reports questions and verification steps for your review.</p>
    <div className="decision-risk-tools">
      <label>Deal type<select value={scope} onChange={(event) => setScope(event.target.value)}>{topics.filter((item) => item !== 'Fraud').map((item) => <option key={item}>{item}</option>)}</select></label>
      <button className="secondary" type="button" onClick={() => { setAnswers({}); setSent(false); }}>Reset checks</button>
      <label className="checkbox-line"><input type="checkbox" checked={sent} onChange={(event) => setSent(event.target.checked)} /> Money already sent</label>
    </div>
    {sent && <div role="status" className="decision-outcome caution"><strong>Contact your bank immediately</strong><p>Ask the bank to initiate its recovery process and keep payment records. For suspected internet-enabled fraud, use the official FBI reporting route.</p><div className="decision-link-row"><SourceLink source={evidenceSources.find(({ name }) => name === 'FBI IC3')} /><SourceLink source={evidenceSources.find(({ name }) => name === 'FBI business email compromise')} /></div></div>}
    <div className={`decision-outcome ${result.level === 'pause' || result.level === 'review' ? 'caution' : ''}`} aria-live="polite">
      <div><strong>{title}</strong><span>{result.reviewed} of {result.total} checked · {result.matches.length} flagged</span></div><p>{description}</p>
      {result.matches.length > 0 && <ul>{result.matches.map((item) => <li key={item.id}>{item.next} <SourceLink source={evidenceSources.find(({ name }) => name === item.source)} /></li>)}</ul>}
    </div>
    <div className="decision-checks">{riskChecks.filter((item) => scope === 'All' || item.area === scope).map((item) => <label key={item.id}><span>{item.title}<small>{item.area}{item.critical ? ' · Payment or signing gate' : ''}</small></span>
      <select value={answers[item.id] ?? ''} onChange={(event) => setAnswers({ ...answers, [item.id]: event.target.value })}><option value="">Unknown</option><option value="flag">Flag present</option><option value="checked">Checked and absent</option></select>
    </label>)}</div>
  </section>;
}

const pilotStart = Object.fromEntries(pilotFields.map(([key, , value]) => [key, value]));
function PaidPilot() {
  const [values, setValues] = useState(pilotStart);
  const result = screenPilot(values);
  return <section className="panel detail decision-panel">
    <h2>Break-even for a paid pilot</h2>
    <p>Enter the cash cost of testing one offer. Use an actual buyer commitment, current quotes, and cash timing before increasing spend.</p>
    <div className="decision-pilot-fields">{pilotFields.map(([key, label, , usd]) => <label key={key}>{label}{usd ? ' ($)' : ''}<input type="number" min={key === 'price' ? '0.01' : '0'} max="1000000000" step={usd ? '0.01' : '1'} value={values[key]} onChange={(event) => setValues({ ...values, [key]: event.target.value })} /></label>)}</div>
    {result ? <>
      <div className="decision-outcome" aria-live="polite"><div><strong>{result.stage}</strong><span>Illustrative month-one model · {Math.round(result.margin * 100)}% contribution margin</span></div></div>
      <div className="decision-pilot-results">
        <article><small>One-time and month-one fixed cost</small><strong>{money.format(result.firstMonthCost)}</strong></article>
        <article><small>Contribution per sale</small><strong>{money.format(result.contribution)}</strong></article>
        <article><small>Sales to cover month one</small><strong>{result.required ?? 'No break-even'}</strong></article>
        <article><small>Month-one modeled result</small><strong>{money.format(result.expectedNet)}</strong></article>
      </div>
      <p>Count only orders whose full price you expect to collect in month one. Use Scenario lab for partial deposits and payment delays. Check refunds, tax, owner pay and labor before budgeting.</p>
    </> : <p role="status">Enter valid non-negative amounts, a positive price, and a whole order count.</p>}
    <h3>Lawful ways to improve the deal</h3>
    <div className="decision-source-grid three">
      <article className="decision-source"><h3>Pre-sell one deliverable</h3><p>Quote a fixed scope with a measurable acceptance test. Track cash collected and minutes of human review.</p></article>
      <article className="decision-source"><h3>Find a buyer with a budget</h3><p>Look up work already bought through award history and open bids. Check mandatory qualifications and actual delivery costs.</p></article>
      <article className="decision-source"><h3>Price the downside first</h3><p>Raise review and fulfillment costs, then cut expected volume. Verify independent bids and reserve cash before you scale.</p></article>
    </div>
  </section>;
}

export function DecisionDesk({ mode, setMode }) {
  return <>
    <header className="decision-mast page-heading">
      <div><h1>Decision lab</h1><p>Verify a claim, check a deal for warning signs, and price a small paid test.</p></div>
      <ShieldCheck aria-hidden="true" size={80} strokeWidth={0.9} />
    </header>
    <div className="decision-tabs segmented" role="group" aria-label="Decision lab tools">
      {decisions.map(([, name, Icon]) => <button key={name} type="button" aria-pressed={mode === name} onClick={() => setMode(name)}><Icon aria-hidden="true" size={17} />{name}</button>)}
    </div>
    <div hidden={mode !== 'Fraud checks'}><FraudChecks /></div>
    <div hidden={mode !== 'Source directory'} className="decision-directory"><Directory /></div>
    <div hidden={mode !== 'Paid pilot'}><PaidPilot /></div>
  </>;
}
