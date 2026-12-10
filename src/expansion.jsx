import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StockWorkspace } from './stock-workspace.jsx';
import { ArrowDownToLine, ArrowRight, ArrowUpRight, Bot, ChevronLeft, ChevronRight, CircleCheck, Search } from 'lucide-react';
import { ideaUniverse, ideaUniverseMethod, screenIdeas } from './idea-universe.js';
import { equityCriteria, equityUniverse } from './equity-data.js';
import { modelRates, operatorEconomics, operatorModels } from './operator-data.js';
import { compact, cutoff, displayDate, dollars } from './model.js';

const decimalDollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const number = new Intl.NumberFormat('en-US');
const scoreLabels = { fit: 'Operator fit', demand: 'Demand signal', capital: 'Capital efficiency', speed: 'Speed to revenue', resilience: 'Resilience' };
const opportunitiesInOrder = screenIdeas(ideaUniverse, {});
const halfVolumeSurplus = ({ economics: econ }) => econ.targetUnits == null ? null : Math.floor(econ.targetUnits / 2) * (econ.price - econ.variable) - econ.fixed;
const modeledProfiles = ideaUniverse
  .map(({ economics: { price, variable, fixed, targetUnits } }) => [price, variable, fixed, targetUnits])
  .filter((profile) => profile.every(Number.isFinite));
const distinctProfiles = new Set(modeledProfiles.map((profile) => profile.join('|'))).size;
const sectors = [...new Set(ideaUniverse.map(({ sector }) => sector))].sort();
const groups = [...new Set(ideaUniverse.map(({ category }) => category))].sort();
const sectorSummary = sectors.map((sector) => {
  const group = opportunitiesInOrder.filter((idea) => idea.sector === sector);
  return { sector, count: group.length, score: group[0].score };
}).sort((a, b) => b.score - a.score || a.sector.localeCompare(b.sector));
const distinctLeaders = sectorSummary.slice(0, 5).map(({ sector }) => opportunitiesInOrder.find((idea) => idea.sector === sector));

export const expansionCounts = { ideas: ideaUniverse.length, sectors: sectors.length, securities: equityUniverse.length, operators: operatorModels.length };

function Evidence({ items }) {
  return <div className="sources">{items.map(({ title, url }, index) => <a key={`${url}-${index}`} href={url} target="_blank" rel="noreferrer">{title}<ArrowUpRight size={13} /></a>)}</div>;
}

export function ResearchMast({ theme, title, children }) {
  return <section className={`research-mast mast-${theme}`}><div><h1>{title}</h1><p>{children}</p></div></section>;
}

function Value({ label, children, tone = '' }) {
  return <div className="signal-metric"><span>{label}</span><strong className={tone}>{children}</strong></div>;
}

function Scale({ label, value }) {
  return <div className="signal-scale"><span>{label}</span><meter min="0" max="100" value={value} aria-label={label} /><strong>{value}</strong></div>;
}

const launchRange = (item) => `${compact(item.launch.low)} – ${compact(item.launch.high)}`;
const monthlySurplus = (item) => item.economics.monthlySurplus == null ? 'Needs underwriting' : dollars(item.economics.monthlySurplus);

export function SignalIndex({ openIdeas }) {
  return <div className="signal-grid">
    <section className="panel signal-panel"><div className="section-heading"><div><h2>Opportunity signal index</h2><p>Leading concepts across different sectors.</p></div><button className="text-button" onClick={() => openIdeas()}>Open the screen <ChevronRight size={15} /></button></div>
      <div className="table-wrap"><table className="signal-table"><thead><tr><th scope="col">Idea</th><th scope="col">Base launch</th><th scope="col">Score</th></tr></thead><tbody>{distinctLeaders.map((idea) => <tr key={idea.id}>
        <th scope="row"><button className="table-link" aria-label={idea.title} onClick={() => openIdeas({ id: idea.id })}>{idea.archetype}</button><small>{idea.customer} · {idea.variant}</small></th><td>{compact(idea.launch.base)}</td><td className="score">{idea.score}</td>
      </tr>)}</tbody></table></div>
    </section>
    <section className="panel signal-panel"><div className="section-heading"><div><h2>Where to look</h2><p>Top screening score in each sector.</p></div></div>
      <div className="sector-bars">{sectorSummary.slice(0, 7).map(({ sector, score, count }) => <button key={sector} onClick={() => openIdeas({ sector })}><span>{sector}<small>{count} ideas</small></span><span className="sector-track" aria-hidden="true"><i style={{ width: `${score}%` }} /></span><strong>{score}</strong></button>)}</div>
    </section>
  </div>;
}

const defaults = { query: '', sector: '', category: '', location: '', budget: '', minAi: '', sort: 'score', stress: false, distinct: false };
const pageSize = 12;
const presets = [
  ['Highest modeled surplus', { sort: 'surplus', distinct: true }], ['Launch under $10K', { budget: '9999', category: 'Business' }],
  ['AI-ready under $10K', { budget: '9999', minAi: '80', sort: 'ai' }], ['Grow an existing business', { category: 'Growth', distinct: true }],
];

function saveCsv(ideas) {
  const quote = (value) => {
    const field = String(value ?? '');
    const literal = typeof value !== 'number' && /^[=+\-@\t\r]/.test(field) ? `'${field}` : field;
    return `"${literal.replaceAll('"', '""')}"`;
  };
  const headers = [
    'ID', 'Idea', 'Operating model', 'Delivery variant', 'Sector', 'Strategy', 'Buyer', 'Offer', 'Sales channel', 'Geography',
    'Low launch USD', 'Base launch USD', 'High launch USD', 'Target units monthly', 'Unit price USD', 'Unit variable cost USD',
    'Monthly fixed cost USD', 'Monthly break-even units', 'Modeled monthly surplus USD', 'Monthly surplus at half target USD',
    'Screening score', 'AI readiness', 'AI workflow', 'Human control point', 'Uncertainty', 'Pilot test', 'Stop signal', 'Evidence URLs',
  ];
  const rows = [headers, ...ideas.map((idea) => {
    const { targetUnits, price, variable, fixed, breakEvenUnits, monthlySurplus } = idea.economics;
    return [
      idea.id, idea.title, idea.archetype, idea.variant, idea.sector, idea.category, idea.customer, idea.offer, idea.channel,
      idea.geography, idea.launch.low, idea.launch.base, idea.launch.high, targetUnits, price, variable, fixed, breakEvenUnits,
      monthlySurplus, halfVolumeSurplus(idea), idea.score, idea.ai.readiness, idea.ai.workflow, idea.ai.checkpoint,
      idea.uncertainty, idea.test, idea.kill, idea.evidence.map(({ url }) => url).join(' | '),
    ];
  })];
  const file = new Blob(['\uFEFF', rows.map((row) => row.map(quote).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const link = Object.assign(document.createElement('a'), { href: url, download: `margin-atlas-${ideas.length}-ideas.csv` });
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function IdeaInspector({ idea, focus, focusVersion, onModel }) {
  useEffect(() => {
    if (focusVersion && focus.current) focus.current.focus();
  }, [focus, focusVersion]);
  if (!idea) return null;
  const econ = idea.economics;
  return <article ref={focus} tabIndex={-1} className="panel detail idea-inspector" aria-label="Selected idea" key={idea.id}>
    <div className="item-kind">{idea.sector} · {idea.category}</div><h2>{idea.archetype}</h2><p>{idea.offer}</p>
    <div className="signal-metrics"><Value label="Startup cash" tone="mint">{launchRange(idea)}</Value><Value label="Modeled monthly surplus">{monthlySurplus(idea)}</Value></div>
    {econ.price != null && <button className="primary model-idea" onClick={() => onModel(idea)}>Stress-test cash flow <ArrowRight size={16} /></button>}
    <dl className="data-list"><div><dt>Buyer</dt><dd>{idea.customer}</dd></div><div><dt>Delivery model</dt><dd>{idea.variant}</dd></div><div><dt>Sales channel</dt><dd>{idea.channel}</dd></div><div><dt>Geography</dt><dd>{idea.geography}</dd></div></dl>
    {econ.price != null && <div className="model-note"><strong>Economics at assumed mature volume</strong><p>{number.format(econ.targetUnits)} {econ.unit} per month at {dollars(econ.price)} per unit. Variable cost {dollars(econ.variable)} per unit, fixed cost {dollars(econ.fixed)} per month, break-even {econ.breakEvenUnits == null ? 'unavailable' : `${number.format(econ.breakEvenUnits)} units`}.</p><p>At half the assumed volume, the monthly surplus is {dollars(halfVolumeSurplus(idea))}.</p></div>}
    <h3>Screening score · {idea.score}/100</h3><div className="score-scales">{Object.entries(idea.scoreParts).map(([key, value]) => <Scale key={key} label={`${scoreLabels[key]} (${ideaUniverseMethod.scoreWeights[key]}%)`} value={value} />)}</div>
    <div className="validation-grid"><section><h3>Test before spending</h3><p>{idea.test}</p></section><section><h3>Stop signal</h3><p>{idea.kill}</p></section></div>
    <h3>AI readiness · {idea.ai.readiness}/100</h3><p>{idea.ai.workflow}</p><p>{idea.ai.checkpoint}</p><p className="subtle">{idea.launch.basis}</p><p className="subtle">{idea.uncertainty}</p>
    <Evidence items={idea.evidence} />
  </article>;
}

const dealScreen = [
  ['Trucking', 34, 1300000, 477848], ['Heavy construction', 65, 1200000, 469149], ['Architecture and engineering', 34, 825000, 451450], ['Metal product manufacturing', 39, 1500000, 381074], ['Electrical and mechanical contracting', 57, 845000, 375500], ['HVAC', 123, 800000, 315225], ['IT and software services', 44, 775000, 309062],
];

function ProfitEvidence() {
  return <section className="panel detail profit-evidence"><h2>Where observed profits are concentrated</h2><div className="signal-metrics"><Value label="Manufacturing · U.S. corporate pretax net income less deficit, TY2022">$1.50T</Value><Value label="Finance and insurance · same IRS measure">$1.03T</Value><Value label="Systems and application software · public net margin, Jan. 2026">25.49%</Value></div>
    <p>Industry totals reflect scale. Public-company margins reflect a different population. Compare a local business using recurring customers, normalized owner pay, reinvestment, and the price you actually pay.</p><Evidence items={[{ title: 'IRS · Corporate returns, figures A and B', url: 'https://www.irs.gov/pub/irs-prior/p16--092025.pdf' }, { title: 'NYU Stern · Industry margins', url: 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/margin.html' }]} />
    <h3>High-cash-flow acquisition categories</h3><p>FY2025 U.S. reported sales by subsector, minimum 30 deals, ranked by median reported cash flow in the screened categories. Maintained publisher table. Broker-reported cash flow can include owner add-backs.</p>
    <div className="table-wrap"><table className="cost-table"><thead><tr><th scope="col">Subsector</th><th scope="col">Deals</th><th scope="col">Median price</th><th scope="col">Median cash flow</th></tr></thead><tbody>{dealScreen.map(([sector, count, price, flow]) => <tr key={sector}><th scope="row">{sector}</th><td>{count}</td><td>{dollars(price)}</td><td>{dollars(flow)}</td></tr>)}</tbody></table></div><Evidence items={[{ title: 'BizBuySell · FY2025 transaction tables', url: 'https://www.bizbuysell.com/insight-report-data-tables/' }, { title: 'BizBuySell · January 2026 recap', url: 'https://www.bizbuysell.com/blog/2025-year-in-review/' }]} />
  </section>;
}

export function IdeaDesk({ start, onModel }) {
  const [filters, setFilters] = useState(() => ({ ...defaults, sector: start?.sector ?? '' }));
  const [selected, setSelected] = useState(start?.id ?? null);
  const [page, setPage] = useState(1);
  const [focusVersion, setFocusVersion] = useState(0);
  const focus = useRef(null);
  const items = useMemo(() => {
    const screened = screenIdeas(ideaUniverse, {
      ...filters,
      budget: filters.budget === '' ? undefined : Math.max(0, Number(filters.budget)),
      minAi: filters.minAi === '' ? undefined : Number(filters.minAi),
    });
    const withinStress = filters.stress ? screened.filter((idea) => halfVolumeSurplus(idea) > 0) : screened;
    if (!filters.distinct) return withinStress;
    const seen = new Set();
    return withinStress.filter((idea) => {
      if (seen.has(idea.archetype)) return false;
      seen.add(idea.archetype);
      return true;
    });
  }, [filters]);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visible = items.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const chosen = items.find((idea) => idea.id === selected) ?? visible[0];
  const update = (name) => (event) => { setFilters({ ...filters, [name]: event.target.value }); setPage(1); setSelected(null); };
  function selectPreset(preset = {}) {
    setFilters({ ...defaults, ...preset });
    setPage(1);
    setSelected(null);
  }
  return <>
    <ResearchMast theme="ideas" title="Idea Universe">Compare {number.format(ideaUniverse.length)} idea configurations by customer, sector, startup budget, profit scenario and AI readiness.</ResearchMast>
    <div className="signal-metrics universe-metrics"><Value label="Idea configurations" tone="mint">{number.format(ideaUniverse.length)}</Value><Value label="Distinct economics profiles">{number.format(distinctProfiles)}</Value><Value label="Sectors">{sectors.length}</Value><Value label="Base launch under $10K">{number.format(ideaUniverse.filter((idea) => idea.launch.base < 10000).length)}</Value><Value label="AI readiness 80+">{number.format(ideaUniverse.filter((idea) => idea.ai.readiness >= 80).length)}</Value></div>
    <section className="panel detail idea-controls" aria-label="Filter ideas">
      <div className="idea-filters"><label className="search-field">Search ideas<span><Search size={16} /><input type="search" placeholder="Bid, repair, logistics…" value={filters.query} onChange={update('query')} /></span></label>
        <label>Sector<select value={filters.sector} onChange={update('sector')}><option value="">All sectors</option>{sectors.map((sector) => <option key={sector}>{sector}</option>)}</select></label>
        <label>Strategy<select value={filters.category} onChange={update('category')}><option value="">All strategies</option>{groups.map((group) => <option key={group}>{group}</option>)}</select></label>
        <label>Geography<select value={filters.location} onChange={update('location')}><option value="">All markets</option><option value="inland">Inland Empire</option><option value="coastal">LA / Orange County</option><option value="phoenix">Phoenix</option><option value="remote">Remote</option></select></label>
        <label>Max base launch ($)<input type="number" min="0" value={filters.budget} placeholder="Any budget" onChange={update('budget')} /></label>
        <label>AI readiness<select value={filters.minAi} onChange={update('minAi')}><option value="">Any level</option><option value="60">60 or higher</option><option value="80">80 or higher</option></select></label>
        <label>Sort by<select value={filters.sort} onChange={update('sort')}><option value="score">Screening score</option><option value="surplus">Modeled monthly surplus</option><option value="cost">Lowest base launch</option><option value="ai">AI readiness</option></select></label>
      </div>
      <div className="results-bar"><span role="status">{number.format(items.length)} of {number.format(ideaUniverse.length)} ideas</span>{[['stress', 'Positive at half volume'], ['distinct', 'One variant per model']].map(([key, label]) => <label className="checkbox-line" key={key}><input type="checkbox" checked={filters[key]} onChange={(event) => { setFilters({ ...filters, [key]: event.target.checked }); setPage(1); setSelected(null); }} />{label}</label>)}<button className="text-button" onClick={() => selectPreset()}>Clear filters</button><button className="secondary" disabled={!items.length} onClick={() => saveCsv(items)}><ArrowDownToLine size={15} /> Export results</button></div>
      <div className="preset-row" role="group" aria-label="Screening presets">{presets.map(([label, preset]) => <button className="secondary" key={label} onClick={() => selectPreset(preset)}>{label}</button>)}</div>
    </section>
    <div className="index-layout"><section className="panel signal-panel" aria-label="Idea results"><div className="table-wrap"><table className="signal-table idea-table"><thead><tr><th scope="col">Idea</th><th scope="col">Base launch</th><th scope="col">Monthly surplus*</th><th scope="col">Score</th></tr></thead><tbody>{visible.map((idea) => <tr key={idea.id} className={idea.id === chosen?.id ? 'selected-row' : ''}>
      <th scope="row"><button className="table-link" aria-pressed={idea.id === chosen?.id} aria-label={idea.title} onClick={() => { setSelected(idea.id); setFocusVersion((version) => version + 1); }}>{idea.archetype}</button><small>{idea.customer} · {idea.variant}</small></th><td>{compact(idea.launch.base)}</td><td>{idea.economics.monthlySurplus == null ? '—' : compact(idea.economics.monthlySurplus)}</td><td className="score">{idea.score}</td>
    </tr>)}</tbody></table></div>
    {!visible.length && <p className="empty-state">No ideas match these filters. Change the budget, keyword or geography.</p>}
    <p className="table-foot">*Planning case at assumed volume, before financing and taxes.</p>
    <div className="pagination"><button className="secondary" disabled={currentPage === 1} onClick={() => { setPage(currentPage - 1); setSelected(null); }}><ChevronLeft size={16} />Previous</button><span>Page {currentPage} of {totalPages}</span><button className="secondary" disabled={currentPage >= totalPages} onClick={() => { setPage(currentPage + 1); setSelected(null); }}>Next<ChevronRight size={16} /></button></div>
    </section><IdeaInspector idea={chosen} focus={focus} focusVersion={focusVersion} onModel={onModel} /></div>
    <ProfitEvidence />
    <section className="panel detail"><h2>Screening methodology</h2><p>{ideaUniverseMethod.archetypes} authored operating models × {ideaUniverseMethod.buyerApplicationsPerArchetype} buyer applications × {ideaUniverseMethod.deliveryModelsPerApplication} routes to market or delivery models. The rows are concepts to test. Scores reflect relative screening priority.</p><p>{number.format(modeledProfiles.length)} configurations share {number.format(distinctProfiles)} distinct combinations of unit price, variable unit cost, monthly fixed cost and target volume. The remaining {number.format(ideaUniverse.length - modeledProfiles.length)} need deal or savings inputs.</p><p>{ideaUniverseMethod.economicsNote} The target volumes are designed to demonstrate profitable cases. The half-volume filter tests that assumption.</p><Evidence items={[{ title: 'SBA · Break-even guide', url: 'https://bec.www.sba.gov/breakevenpointcalculator' }, { title: 'BLS · Employer-establishment survival', url: 'https://www.bls.gov/opub/ted/2024/34-7-percent-of-business-establishments-born-in-2013-were-still-operating-in-2023.htm' }]} /></section>
  </>;
}

const equityScore = (item) => Math.round(equityCriteria.reduce((value, criterion) => value + item.ratings[criterion.key] * criterion.weight / 100, 0));

const stockWatchKey = 'margin-atlas-stock-watch-v1';
const stockWatchNumbers = [
  { key: 'reference', label: 'Reference price ($)', max: 10000000 },
  { key: 'target', label: 'Watch target ($)', max: 10000000 },
  { key: 'downside', label: 'Downside price assumption ($)', min: 0, max: 10000000 },
  { key: 'capital', label: 'Position capital limit ($)', max: 100000000 },
  { key: 'loss', label: 'Modeled loss limit ($)', max: 100000000 },
];
const emptyStockWatch = {
  reference: '', referenceDate: '', target: '', downside: '', capital: '', loss: '', note: '',
};

function stockWatchError(watch) {
  if (stockWatchNumbers.some(({ key, min = 0.01, max }) => typeof watch[key] !== 'string' ||
    (watch[key] !== '' && !(Number(watch[key]) >= min && Number(watch[key]) <= max)))) {
    return 'Enter amounts within the field limits.';
  }
  if (typeof watch.referenceDate !== 'string' || typeof watch.note !== 'string' || watch.note.length > 300) {
    return 'Check the date and keep the research note within 300 characters.';
  }
  if (Boolean(watch.reference) !== Boolean(watch.referenceDate)) return 'Enter the reference price and its date together.';
  if (watch.referenceDate) {
    const date = new Date(`${watch.referenceDate}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(watch.referenceDate) || !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== watch.referenceDate) return 'Enter a valid reference price date.';
  }
  if (watch.reference && watch.downside && Number(watch.downside) >= Number(watch.reference)) {
    return 'Use a downside price below the reference price for sizing.';
  }
  return '';
}

function loadStockWatches() {
  try {
    const saved = JSON.parse(localStorage.getItem(stockWatchKey) ?? '{}');
    return Object.fromEntries(equityUniverse.flatMap(({ symbol }) => {
      const watch = saved?.[symbol];
      return watch && !stockWatchError(watch) ? [[symbol, watch]] : [];
    }));
  } catch { return {}; }
}

function StockWatchScenario({ symbol, saved, onSave, onRemove }) {
  const [watch, setWatch] = useState(saved ?? emptyStockWatch);
  const [feedback, setFeedback] = useState('');
  const error = stockWatchError(watch);
  const cents = (key) => Math.round(Number(watch[key]) * 100);
  const reference = cents('reference');
  const target = cents('target');
  const perShareLoss = reference - cents('downside');
  const capital = cents('capital');
  const loss = cents('loss');
  const canSize = !error && reference > 0 && watch.downside !== '' && perShareLoss > 0 && capital > 0 && loss > 0;
  const shares = canSize ? Math.floor(Math.min(capital / reference, loss / perShareLoss)) : null;
  const targetChange = !error && reference > 0 && target > 0 ? (target / reference - 1) * 100 : null;
  const change = (key) => (event) => {
    setWatch({ ...watch, [key]: event.target.value });
    setFeedback('');
  };

  function save(event) {
    event.preventDefault();
    if (error) {
      setFeedback(error);
      return;
    }
    setFeedback(onSave(symbol, { ...watch, note: watch.note.trim() })
      ? 'Watch entry saved in this browser.' : 'Watch entry added for this view. Browser storage is unavailable.');
  }

  function remove() {
    const persisted = onRemove(symbol);
    setWatch(emptyStockWatch);
    setFeedback(persisted ? 'Watch entry removed.' : 'Removed from this view. Browser storage is unavailable.');
  }

  return <details className="model-note">
    <summary>{symbol} watch and sizing {saved && '· Saved'}</summary>
    <p>Enter a manually sourced, dated reference price and your own scenario assumptions. Prices change here when you edit them.</p>
    <form onSubmit={save}>
      <div className="input-grid">
        {stockWatchNumbers.map(({ key, label, min = 0.01, max }) => <label key={key}>{label}<input type="number" min={min} max={max} step="0.01" value={watch[key]} onChange={change(key)} /></label>)}
        <label>Reference price date<input type="date" value={watch.referenceDate} onChange={change('referenceDate')} /></label>
        <label>Research note<input type="text" maxLength="300" value={watch.note} onChange={change('note')} placeholder="Source or thesis to revisit" /></label>
      </div>
      <div className="preset-row"><button className="primary" type="submit">{saved ? 'Update watch entry' : 'Save to watchlist'}</button>{saved && <button className="secondary" type="button" onClick={remove}>Remove from watchlist</button>}</div>
    </form>
    <p role="status">{feedback || error}</p>
    {(targetChange !== null || shares !== null) && <div className="signal-metrics" aria-label="Hypothetical share scenario">
      {targetChange !== null && <Value label={`Target move from ${displayDate(watch.referenceDate)} reference`}>{targetChange >= 0 ? '+' : ''}{targetChange.toFixed(1)}%</Value>}
      {shares !== null && <>
        <Value label="Whole shares within both entered limits">{number.format(shares)}</Value>
        <Value label="Hypothetical entry cost">{decimalDollars.format(shares * reference / 100)}</Value>
        <Value label="Modeled loss at downside price">{decimalDollars.format(shares * perShareLoss / 100)}</Value>
      </>}
    </div>}
    <p className="subtle">Sizing uses the lower of capital divided by reference price and loss limit divided by the price decline, rounded down. Gaps, slippage, and fees can increase the loss.</p>
  </details>;
}

function Valuation({ symbol }) {
  const [eps, setEps] = useState('');
  const [multiple, setMultiple] = useState('');
  const value = Math.max(0, Number(eps)) * Math.max(0, Number(multiple));
  const valid = Number(eps) > 0 && Number(eps) <= 10000 && Number(multiple) > 0 && Number(multiple) <= 1000;
  return <div className="model-note"><h3>{symbol} valuation scenario</h3><p>Enter a normalized annual EPS and P/E assumption to see the implied share price. Use a different valuation method for negative earnings or where EPS is unsuitable.</p><div className="input-grid"><label>EPS ($)<input type="number" min="0.01" max="10000" step="0.01" value={eps} onChange={(event) => setEps(event.target.value)} /></label><label>P/E multiple<input type="number" min="0.01" max="1000" step="0.01" value={multiple} onChange={(event) => setMultiple(event.target.value)} /></label></div><p className="mint" role="status">{valid ? `Implied share price ${decimalDollars.format(value)}` : 'Enter two positive assumptions to calculate.'}</p></div>;
}

export function StockDesk() {
  const [kind, setKind] = useState('Stock');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [watches, setWatches] = useState(loadStockWatches);
  const [watchOnly, setWatchOnly] = useState(false);
  const focus = useRef(null);
  const [focusVersion, setFocusVersion] = useState(0);
  const items = useMemo(() => equityUniverse.filter((item) => item.kind === kind && (!watchOnly || watches[item.symbol]) &&
    `${item.symbol} ${item.name} ${item.sector}`.toLowerCase().includes(query.toLowerCase().trim()))
    .sort((a, b) => equityScore(b) - equityScore(a) || a.symbol.localeCompare(b.symbol)), [kind, query, watchOnly, watches]);
  const item = items.find(({ symbol }) => symbol === selected) ?? items[0];
  const equityCounts = equityUniverse.reduce((counts, entry) => ({ ...counts, [entry.kind]: (counts[entry.kind] ?? 0) + 1 }), {});
  useEffect(() => { if (focusVersion && focus.current) focus.current.focus(); }, [focusVersion]);

  function updateWatch(symbol, watch) {
    const next = { ...watches };
    if (watch) next[symbol] = watch;
    else delete next[symbol];
    setWatches(next);
    try {
      localStorage.setItem(stockWatchKey, JSON.stringify(next));
      return true;
    } catch { return false; }
  }

  return <>
    <ResearchMast theme="stocks" title="Stock Desk">Research public companies and funds using dated disclosures, valuation questions and risks.</ResearchMast>
    <div className="signal-metrics universe-metrics"><Value label="Individual stocks" tone="mint">{equityCounts.Stock}</Value><Value label="Exchange-traded funds">{equityCounts.ETF}</Value><Value label="Evidence cutoff">{displayDate(cutoff)}</Value></div>
    <section className="panel detail stock-controls"><div className="segmented" role="group" aria-label="Security type"><button aria-pressed={kind === 'Stock'} onClick={() => { setKind('Stock'); setQuery(''); setSelected(null); }}>Stocks</button><button aria-pressed={kind === 'ETF'} onClick={() => { setKind('ETF'); setQuery(''); setSelected(null); }}>ETFs</button></div><label className="search-field">Find a security<span><Search size={16} /><input type="search" placeholder="Ticker, issuer or sector" value={query} onChange={(event) => setQuery(event.target.value)} /></span></label><label className="checkbox-line"><input type="checkbox" checked={watchOnly} onChange={(event) => setWatchOnly(event.target.checked)} />Watchlist only</label><span role="status">{items.length} results</span></section>
    <div className="index-layout stock-layout"><section className="panel signal-panel" aria-label="Securities"><div className="table-wrap"><table className="signal-table"><thead><tr><th scope="col">Security</th><th scope="col">Dated observation</th><th scope="col">Research score</th></tr></thead><tbody>{items.map((entry) => <tr key={entry.symbol} className={entry.symbol === item?.symbol ? 'selected-row' : ''}><th scope="row"><button className="table-link" aria-pressed={entry.symbol === item?.symbol} onClick={() => { setSelected(entry.symbol); setFocusVersion((version) => version + 1); }}>{entry.symbol}</button><small>{entry.name} · {entry.sector}</small>{watches[entry.symbol] && <small>{watches[entry.symbol].target ? `Watching ${decimalDollars.format(Number(watches[entry.symbol].target))}` : 'On watchlist'}</small>}</th><td><strong>{entry.observation.value}</strong><small>{entry.observation.label}</small></td><td className="score">{equityScore(entry)}</td></tr>)}</tbody></table></div>{!items.length && <p className="empty-state">No securities match these filters.</p>}</section>
      {item && <article className="panel detail idea-inspector equity-inspector" aria-label="Selected security" ref={focus} tabIndex={-1}>
        <div className="item-kind">{item.kind} · {item.sector}</div><h2>{item.symbol} <span>{item.name}</span></h2><div className="observed-number"><strong>{item.observation.value}</strong><span>{item.observation.label} · {displayDate(item.observation.asOf)}</span></div><p>{item.observation.definition}</p>
        <h3>Research thesis</h3><p>{item.thesis}</p><h3>What could change the thesis</h3><p>{item.catalyst}</p><h3>Risk</h3><p>{item.risk}</p><h3>Price and diligence check</h3><p>{item.gate}</p><Evidence items={item.evidence} />
        {item.kind === 'Stock' && <Valuation key={item.symbol} symbol={item.symbol} />}
        <StockWatchScenario key={`watch-${item.symbol}`} symbol={item.symbol} saved={watches[item.symbol]} onSave={updateWatch} onRemove={(symbol) => updateWatch(symbol, null)} />
        <StockWorkspace key={`evidence-${item.symbol}`} item={item} watch={watches[item.symbol]} />
        <details><summary>Research score components</summary><div className="score-scales">{equityCriteria.map(({ key, label, weight }) => <Scale key={key} label={`${label} (${weight}%)`} value={item.ratings[key]} />)}</div></details>
      </article>}
    </div>
    <section className="panel detail"><h2>How to use the rankings</h2><p>Scores prioritize research within the selected instrument type. Current price, portfolio fit and expected return are outside the score. Some issuers report different performance metrics. Read the definition and period before comparing numbers.</p><dl className="data-list">{equityCriteria.map(({ label, description }) => <div key={label}><dt>{label}</dt><dd>{description}</dd></div>)}</dl></section>
  </>;
}

function CostModel({ operator }) {
  const initial = { price: operator.price, volume: operator.volume, reviewMinutes: operator.reviewMinutes, reviewerRate: 55, overhead: operator.overhead, inputTokens: 20000, outputTokens: 3000, runs: 1 };
  const [inputs, setInputs] = useState(initial);
  const [provider, setProvider] = useState(0);
  const rate = modelRates[provider];
  const values = operatorEconomics(inputs, rate);
  const fields = [
    ['price', 'Price per unit ($)', 100000], ['volume', 'Monthly units', 100000], ['reviewMinutes', 'Review minutes per unit', 1440], ['reviewerRate', 'Loaded review rate ($/hr)', 10000], ['overhead', 'Other monthly operating costs ($)', 1000000], ['inputTokens', 'Input tokens per pass', 1000000], ['outputTokens', 'Output tokens per pass', 1000000], ['runs', 'Model passes per unit', 100],
  ];
  return <section className="panel detail operator-model" aria-label="AI operating economics"><div className="section-heading"><h2>Monthly operating model</h2><button className="secondary" onClick={() => { setInputs(initial); setProvider(0); }}>Reset</button></div>
    <label className="provider-select">Dated API rate<select value={provider} onChange={(event) => setProvider(Number(event.target.value))}>{modelRates.map((entry, index) => <option key={entry.name} value={index}>{entry.name}</option>)}</select></label>
    <div className="input-grid">{fields.map(([key, label, cap]) => <label key={key}>{label}<input type="number" min="0" max={cap} value={inputs[key]} onChange={(event) => setInputs({ ...inputs, [key]: event.target.value === '' ? '' : Math.max(0, Math.min(cap, Number(event.target.value))) })} /></label>)}</div>
    <div className="signal-metrics"><Value label="Revenue">{dollars(values.revenue)}</Value><Value label="Model API cost">{decimalDollars.format(values.inference)}</Value><Value label="Human review cost">{dollars(values.review)}</Value><Value label="Operating contribution" tone={values.contribution >= 0 ? 'mint' : 'amber'}>{dollars(values.contribution)}</Value></div>
    <p className="table-foot">Assumed sales volume and review time. Other costs should cover hosting, security, exceptions, support, tools and sales. Contribution excludes financing, tax and launch spending.</p><Evidence items={[{ title: `${rate.name} release pricing`, url: rate.source }]} />
  </section>;
}

export function OperatorDesk() {
  const [active, setActive] = useState(operatorModels[0].id);
  const operator = operatorModels.find(({ id }) => id === active);
  return <>
    <ResearchMast theme="operators" title="AI Operators">Design companies where AI runs repeatable production and people handle approvals, exceptions and customer obligations.</ResearchMast>
    <div className="operator-grid" role="group" aria-label="AI company models">{operatorModels.map((item) => <button key={item.id} className="operator-tile" aria-pressed={item.id === active} onClick={() => setActive(item.id)}><Bot size={20} /><span><strong>{item.title}</strong><small>{item.customer}</small><small>{compact(item.launch[1])} base launch</small></span><ChevronRight size={16} /></button>)}</div>
    <section className="panel detail operator-workflow"><div className="section-heading"><div><h2>{operator.title}</h2><p>{operator.outcome}</p></div><span className="launch-pill">{compact(operator.launch[0])} – {compact(operator.launch[2])} launch</span></div>
      <ol className="workflow-steps">{operator.stages.map((stage, index) => <li key={stage}><span>{index + 1}</span>{stage}{index < operator.stages.length - 1 && <ArrowRight size={15} />}</li>)}</ol>
      <div className="human-gate"><CircleCheck size={21} /><div><strong>Human control point</strong><p>{operator.gate}</p></div></div>
      <div className="two-columns"><section><h3>Pilot</h3><p>{operator.experiment}</p></section><section><h3>Stop signal</h3><p>{operator.stop}</p></section></div><Evidence items={operator.evidence} />
    </section>
    <div className="two-columns operator-detail-grid"><section className="panel detail"><h2>Base launch costs</h2><div className="table-wrap"><table className="cost-table"><thead><tr><th scope="col">Cost</th><th scope="col">Estimate</th></tr></thead><tbody>{operator.launchLines.map(([label, cost]) => <tr key={label}><th scope="row">{label}</th><td>{dollars(cost)}</td></tr>)}<tr className="total"><th scope="row">Opening budget</th><td>{dollars(operator.launch[1])}</td></tr></tbody></table></div><p>Start with a bounded pilot and approved inputs. Release decisions, contracts, payment and regulated judgments require the accountable operator.</p></section><CostModel key={operator.id} operator={operator} /></div>
  </>;
}
