import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { cutoff, displayDate } from './model.js';
import { caseValuation, fundTradingScenario, referenceMatches, stockEvidence, validEvidenceUrl, validObservationDate } from './stock-evidence.js';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const decimal = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });
const views = [['filings', 'Filings and catalysts'], ['quote', 'Quote source'], ['calculator', 'Sensitivity']];
const quoteTypes = [
  ['close', 'Regular session close'],
  ['intraday', 'Intraday market quote'],
  ['adjusted', 'Adjusted historical close'],
  ['nav', 'Fund NAV'],
];
const conclusions = [
  ['supports', 'Supports the thesis'],
  ['mixed', 'Mixed evidence'],
  ['weakens', 'Weakens the thesis'],
  ['unavailable', 'Evidence unavailable'],
];
const valuationMethods = [
  { key: 'eps', label: 'Price to earnings', basis: 'Normalized annual EPS ($)' },
  { key: 'fcf', label: 'Price to free cash flow', basis: 'Normalized annual free cash flow per share ($)' },
  { key: 'tbv', label: 'Price to tangible book value', basis: 'Tangible book value per share ($)' },
];

const signed = (value, digits = 1) => `${value > 0 ? '+' : ''}${value.toFixed(digits)}`;
const valueOf = (unit, value) => unit === 'pp' ? `${decimal.format(value)}%` : `$${decimal.format(value)}B`;
const storageKey = (symbol) => `margin-atlas-research-${symbol}-v1`;

function loadWorkspace(symbol) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(symbol)) ?? '{}');
    return {
      quote: saved?.quote && validEvidenceUrl(saved.quote.url) ? saved.quote : null,
      review: saved?.review && validEvidenceUrl(saved.review.url) && validObservationDate(saved.review.date) ? saved.review : null,
    };
  } catch {
    return { quote: null, review: null };
  }
}

function EvidenceLink({ href, children }) {
  return <a href={href} target="_blank" rel="noreferrer">{children}<ArrowUpRight size={13} /></a>;
}

function Stat({ label, children }) {
  return <div className="signal-metric"><span>{label}</span><strong>{children}</strong></div>;
}

function FilingComparison({ metric }) {
  const change = metric.recent - metric.prior;
  const difference = metric.unit === 'pp' ? `${signed(change)} pp` : `${signed(change / metric.prior * 100)}%`;
  return <div aria-label="Comparable issuer figures">
    <h4>{metric.label}</h4>
    <div className="signal-metrics">
      <Stat label={metric.periods[0]}>{valueOf(metric.unit, metric.prior)}</Stat>
      <Stat label={metric.periods[1]}>{valueOf(metric.unit, metric.recent)}</Stat>
      <Stat label="Period change">{difference}</Stat>
    </div>
    <p className="subtle">{metric.context}</p>
  </div>;
}

function ResearchReview({ saved, onSave }) {
  const [form, setForm] = useState(saved ?? { result: 'mixed', date: '', url: '', note: '' });
  const [message, setMessage] = useState('');
  const change = (key) => ({ target }) => {
    setForm({ ...form, [key]: target.value });
    setMessage('');
  };
  return <details>
    <summary>Record your catalyst review{saved && ` · ${conclusions.find(([value]) => value === saved.result)?.[1] ?? 'Saved'}`}</summary>
    {saved && <p>Recorded source dated {displayDate(saved.date)}. {saved.note}</p>}
    {saved && <div className="sources"><EvidenceLink href={saved.url}>Open recorded evidence</EvidenceLink></div>}
    <form onSubmit={(event) => {
      event.preventDefault();
      const url = form.url.trim();
      const note = form.note.trim();
      if (!validEvidenceUrl(url) || !note || !validObservationDate(form.date)) {
        setMessage('Enter a source date, a public HTTPS link, and a specific observation.');
        return;
      }
      setMessage(onSave({ ...form, url, note }) ? 'Research review saved in this browser.' : 'Research review saved for this view. Browser storage is unavailable.');
    }}>
      <div className="input-grid">
        <label>Thesis check<select value={form.result} onChange={change('result')}>{conclusions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label>Research source date<input type="date" value={form.date} onChange={change('date')} required /></label>
        <label>Research source URL<input type="url" value={form.url} onChange={change('url')} maxLength={1500} placeholder="https://" required /></label>
        <label>What changed<input type="text" value={form.note} onChange={change('note')} maxLength={350} required /></label>
      </div>
      <button className="secondary" type="submit">Save research review</button>
      {message && <p role="status">{message}</p>}
    </form>
  </details>;
}

function QuoteSource({ item, watch, saved, onSave }) {
  const [form, setForm] = useState(saved ?? { provider: '', url: '', kind: 'close', time: '' });
  const [message, setMessage] = useState('');
  const hasReference = Boolean(watch?.reference && watch?.referenceDate);
  const matches = referenceMatches(saved, watch);
  const change = (key) => ({ target }) => {
    setForm({ ...form, [key]: target.value });
    setMessage('');
  };
  return <>
    <h4>Watch quote provenance</h4>
    {!hasReference && <p>Save a reference price and its date in the watchlist, then attach its source here.</p>}
    {hasReference && <>
      <p>Watch reference {currency.format(Number(watch.reference))} on {displayDate(watch.referenceDate)}. Sources are entered by you and checked against the saved watch value and date.</p>
      {matches && <p className="mint" role="status">Source attached to this reference. {saved.provider} · {quoteTypes.find(([key]) => key === saved.kind)?.[1]}{saved.kind === 'intraday' && ` at ${saved.time} ET`}.</p>}
      {!matches && saved && <p className="amber" role="status">Watch reference changed. Recheck the source and save it for the new price and date.</p>}
      {!matches && !saved && <p role="status">Source needed for this reference.</p>}
      {matches && <div className="sources"><EvidenceLink href={saved.url}>Open recorded quote source</EvidenceLink></div>}
      <form onSubmit={(event) => {
        event.preventDefault();
        const url = form.url.trim();
        const provider = form.provider.trim();
        if (!validEvidenceUrl(url) || !provider || (form.kind === 'intraday' && !form.time)) {
          setMessage('Enter the provider, a public HTTPS source, and the Eastern time for an intraday quote.');
          return;
        }
        setMessage(onSave({ ...form, url, provider, reference: watch.reference, referenceDate: watch.referenceDate })
          ? 'Quote source saved in this browser.' : 'Quote source saved for this view. Browser storage is unavailable.');
      }}>
        <div className="input-grid">
          <label>Quote provider<input type="text" maxLength={100} value={form.provider} onChange={change('provider')} required /></label>
          <label>Public quote URL<input type="url" maxLength={1500} value={form.url} onChange={change('url')} placeholder="https://" required /></label>
          <label>Price type<select value={form.kind} onChange={change('kind')}>{quoteTypes.filter(([key]) => key !== 'nav' || item.kind === 'ETF').map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          {form.kind === 'intraday' && <label>Quote time (Eastern)<input type="time" value={form.time} onChange={change('time')} required /></label>}
        </div>
        <button className="secondary" type="submit">Attach quote source</button>
        {message && <p role="status">{message}</p>}
      </form>
      <p className="subtle">Compare the correct ticker, currency, share class, price type and time with the linked source. Adjusted closes and NAV are separate from a market price.</p>
    </>}
  </>;
}

function StockSensitivity({ item, reference }) {
  const [method, setMethod] = useState(item.symbol === 'JPM' ? 'tbv' : 'eps');
  const [input, setInput] = useState({ basis: '', downside: '', base: '', upside: '' });
  const values = caseValuation(Object.fromEntries(Object.entries(input).map(([key, value]) => [key, Number(value)])), reference);
  const methodChoice = valuationMethods.find(({ key }) => key === method);
  return <>
    <h4>Three valuation cases</h4>
    <p>Use a positive normalized figure per share and three assumed multiples. This tests how sensitive share value is to the price paid for the same earnings, cash flow, or tangible assets.</p>
    <label>Valuation method<select value={method} onChange={(event) => { setMethod(event.target.value); setInput({ basis: '', downside: '', base: '', upside: '' }); }}>{valuationMethods.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}</select></label>
    <div className="input-grid">{[['basis', methodChoice.basis], ['downside', 'Downside multiple'], ['base', 'Base multiple'], ['upside', 'Upside multiple']].map(([key, label]) => <label key={key}>{label}<input type="number" min="0.01" max={key === 'basis' ? 10000000 : 1000} step="0.01" value={input[key]} onChange={(event) => setInput({ ...input, [key]: event.target.value })} /></label>)}</div>
    {values ? <>
      <div className="table-wrap"><table className="cost-table"><thead><tr><th scope="col">Case</th><th scope="col">Implied price</th>{reference && <th scope="col">Move vs. watch reference</th>}</tr></thead><tbody>
        {values.cases.map(({ price, change }, index) => <tr key={index}><th scope="row">{['Downside', 'Base', 'Upside'][index]}</th><td>{currency.format(price)}</td>{change !== null && <td>{signed(change)}%</td>}</tr>)}
      </tbody></table></div>
      {reference && <p>Matching the recorded watch reference would require {decimal.format(values.requiredMultiple)}× on the entered per-share basis.</p>}
    </> : <p role="status">Enter a positive per-share figure and multiples in downside, base, upside order.</p>}
    {!reference && <p className="subtle">To show moves relative to a price, save a dated market quote and attach its source.</p>}
    <p className="subtle">Scenario prices use the assumptions you enter. For zero or negative earnings, consider a different valuation basis.</p>
  </>;
}

function FundSensitivity({ expenseBps }) {
  const [input, setInput] = useState({ bid: '', ask: '', nav: '', amount: '' });
  const values = fundTradingScenario(Object.fromEntries(Object.entries(input).map(([key, value]) => [key, Number(value)])), expenseBps);
  return <>
    <h4>Fund trading and holding costs</h4>
    <p>Use a manually verified bid, ask and NAV from a comparable market time. The expense estimate uses the linked prospectus.</p>
    <div className="input-grid">{[['bid', 'Bid price ($)'], ['ask', 'Ask price ($)'], ['nav', 'Comparable NAV per share ($)'], ['amount', 'Assumed dollar balance']].map(([key, label]) => <label key={key}>{label}<input type="number" min="0.01" max={key === 'amount' ? 100000000 : 10000000} step="0.01" value={input[key]} onChange={(event) => setInput({ ...input, [key]: event.target.value })} /></label>)}</div>
    {values.mid === null && <p role="status">Enter a positive bid, ask and NAV. Bid must be at or below ask.</p>}
    <div className="signal-metrics">
      {values.mid !== null && <><Stat label="Bid–ask midpoint">{currency.format(values.mid)}</Stat><Stat label="Quoted spread">{decimal.format(values.spreadBps)} bps</Stat><Stat label="Midpoint premium / discount">{signed(values.midPremium, 2)}%</Stat></>}
      {values.annualFee !== null && <Stat label="Illustrative annual fund expense">{currency.format(values.annualFee)}</Stat>}
    </div>
    <p className="subtle">Expense assumes an unchanged balance. Actual trade prices, spreads and taxes vary.</p>
    <div className="sources"><EvidenceLink href="https://www.sec.gov/investor/pubs/sec-guide-to-mutual-funds.pdf">SEC guide · Fund expenses, NAV and spread</EvidenceLink></div>
  </>;
}

export function StockWorkspace({ item, watch }) {
  const [active, setActive] = useState('filings');
  const [saved, setSaved] = useState(() => loadWorkspace(item.symbol));
  const evidence = stockEvidence[item.symbol];
  if (!evidence) return null;
  const marketReference = referenceMatches(saved.quote, watch) && ['close', 'intraday'].includes(saved.quote.kind) ? Number(watch.reference) : undefined;

  function save(which, value) {
    const next = { ...saved, [which]: value };
    setSaved(next);
    try {
      localStorage.setItem(storageKey(item.symbol), JSON.stringify(next));
      return true;
    } catch { return false; }
  }

  return <section className="model-note" aria-label={`${item.symbol} research workspace`}>
    <h3>Research workspace</h3>
    <div className="segmented" role="group" aria-label="Research workspace views" style={{ flexWrap: 'wrap' }}>
      {views.map(([key, label]) => <button key={key} type="button" aria-pressed={active === key} onClick={() => setActive(key)}>{label}</button>)}
    </div>
    <div hidden={active !== 'filings'}>
      <h4>Primary disclosures</h4>
      <p>{item.kind === 'ETF' ? 'Fund observation' : 'Fiscal period ended'} {displayDate(item.observation.asOf)} · Evidence through {displayDate(cutoff)}.</p>
      <div className="table-wrap"><table className="cost-table"><thead><tr><th scope="col">Primary source</th><th scope="col">Filed or released</th></tr></thead><tbody>
        {evidence.documents.map(({ label, date, url }) => <tr key={url}><th scope="row"><EvidenceLink href={url}>{label}</EvidenceLink></th><td>{displayDate(date)}</td></tr>)}
      </tbody></table></div>
      {evidence.metric && <FilingComparison metric={evidence.metric} />}
      {evidence.index && <p>Tracked index {evidence.index} · Annual fund expense {decimal.format(evidence.expenseBps / 100)}%.</p>}
      <h4>What to verify next</h4>
      <p>{evidence.monitor}</p>
      <h4>What would change the case</h4>
      <p>{evidence.rethink}</p>
      <ResearchReview saved={saved.review} onSave={(value) => save('review', value)} />
    </div>
    <div hidden={active !== 'quote'}><QuoteSource item={item} watch={watch} saved={saved.quote} onSave={(value) => save('quote', value)} /></div>
    <div hidden={active !== 'calculator'}>{item.kind === 'Stock' ? <StockSensitivity item={item} reference={marketReference} /> : <FundSensitivity expenseBps={evidence.expenseBps} />}</div>
  </section>;
}
