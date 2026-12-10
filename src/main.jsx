import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownRight, ArrowRight, ArrowUpRight, BookOpen, Bot, ChartNoAxesCombined, ChevronRight, Compass, Droplet, FlaskConical, House, Layers, Layers3, MapPin, ReceiptText, RefreshCw, ShieldCheck, Volume2, VolumeX, Wallet } from 'lucide-react';
import { opportunities, investmentOptions } from './opportunity-data.js';
import { taxItems } from './tax-data.js';
import { benchmarks, dailyIdeas, signals, treasury } from './research.js';
import { assumptions, compact, criteria, cutoff, displayDate, dollars, locations, modelFields, rank, samples, simulate, weights } from './model.js';
import './style.css';
import './expansion.css';
import { IdeaDesk, OperatorDesk, SignalIndex, StockDesk, expansionCounts } from './expansion.jsx';
import { screenedIdeaScenario } from './idea-universe.js';
import { ResearchOperations, usePublishedResearch } from './research-operations.jsx';
import { DecisionDesk, DecisionEntry } from './decision-desk.jsx';

const RealEstateDesk = lazy(() => import('./real-estate.jsx').then(({ RealEstateDesk: component }) => ({ default: component })));

const nav = [
  ['Overview', House], ['Idea Universe', Layers3], ['Stock Desk', ChartNoAxesCombined], ['AI Operators', Bot],
  ['Real Estate', House], ['Opportunities', Layers], ['Scenario lab', FlaskConical], ['Tax playbook', ReceiptText], ['Capital', Wallet], ['Decision lab', ShieldCheck], ['Research desk', BookOpen], ['Research Updates', RefreshCw],
];
const sectionSlug = (name) => name.toLowerCase().replaceAll(' ', '-');
const currentSection = () => nav.find(([name]) => `#${sectionSlug(name)}` === location.hash)?.[0] ?? 'Overview';
const pct = (number) => `${Math.round(number * 100)}%`;
const cashRange = (cash) => `${compact(cash.low)} – ${compact(cash.high)}`;
const dollarsAndCents = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const boundInput = (value, min, max) => Math.min(max, Math.max(min, Math.trunc(Number(value))));
const normalizeScenario = (inputs) => Object.fromEntries(modelFields.map(({ key, min = 0, max }) => [key, boundInput(Number.isFinite(Number(inputs[key])) ? inputs[key] : min, min, max)]));

function readScenario() {
  try {
    const saved = JSON.parse(localStorage.getItem('margin-atlas-scenario-v1') ?? 'null');
    if (!saved || typeof saved.item?.title !== 'string' || typeof saved.item.unit !== 'string' || !saved.inputs) return null;
    return { item: { title: saved.item.title.slice(0, 240), unit: saved.item.unit.slice(0, 100), context: String(saved.item.context ?? '').slice(0, 240), screened: saved.item.screened === true }, inputs: normalizeScenario(saved.inputs) };
  } catch { return null; }
}
const localDate = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

function loadRatingUpdates() {
  try {
    const saved = JSON.parse(localStorage.getItem('margin-atlas-ratings-v1') ?? '[]');
    if (!Array.isArray(saved)) return [];
    return saved.filter((update) => update && Object.hasOwn(locations, update.region) && opportunities.some(({ id }) => id === update.id) &&
      Number.isInteger(update.criterion) && update.criterion >= 0 && update.criterion < criteria.length &&
      Number.isInteger(update.value) && update.value >= 0 && update.value <= 100 &&
      typeof update.note === 'string' && typeof update.date === 'string' && typeof update.source === 'string' && update.source.startsWith('https://'));
  } catch { return []; }
}
const allEvidence = new Set([
  ...opportunities.flatMap((item) => item.evidence.map((source) => source.url)),
  ...taxItems.flatMap((item) => item.evidence.map((source) => source.url)),
  ...investmentOptions.flatMap((item) => item.evidence.map((source) => source.url)),
  ...signals.map((item) => item.source), ...benchmarks.map((item) => item.source), treasury.source,
]);

function Sources({ items }) {
  return <div className="sources">{items.map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title} <ArrowUpRight size={13} /></a>)}</div>;
}

function Metric({ label, value, tone = '', detail }) {
  return <div className="metric"><span>{label}</span><strong className={tone}>{value}</strong>{detail && <small>{detail}</small>}</div>;
}

function Header({ title, children }) {
  return <header className="page-heading"><h1>{title}</h1>{children && <p>{children}</p>}</header>;
}

function CashChart({ scenarios }) {
  const canvas = useRef(null);
  const months = scenarios[0].values.length - 1;
  const palette = { Downside: '#f7bc69', Base: '#70f4d0', Upside: '#8cb9fd' };
  useEffect(() => {
    const node = canvas.current;
    const resize = () => {
      const width = node.clientWidth;
      const height = node.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 3);
      node.width = Math.floor(width * ratio);
      node.height = Math.floor(height * ratio);
      const context = node.getContext('2d');
      context.scale(ratio, ratio);
      const margin = { left: width < 360 ? 61 : 69, right: 10, top: 10, bottom: 29 };
      const bottom = height - margin.bottom;
      const left = margin.left;
      const right = width - margin.right;
      const all = scenarios.flatMap((scenario) => scenario.values);
      const min = Math.min(0, ...all);
      const max = Math.max(0, ...all);
      const span = max - min || 1;
      const y = (number) => bottom - (number - min) * (bottom - margin.top) / span;
      const x = (month) => left + month * (right - left) / months;
      context.font = '12px system-ui';
      context.fillStyle = '#9caec4';
      context.textAlign = 'right';
      context.textBaseline = 'middle';
      for (let tick = 0; tick <= 4; tick += 1) {
        const value = min + span * tick / 4;
        const position = y(value);
        context.fillText(compact(value), left - 8, position);
        context.strokeStyle = '#293849';
        context.beginPath(); context.moveTo(left, position); context.lineTo(right, position); context.stroke();
      }
      context.textAlign = 'center';
      for (const month of [0, Math.round(months / 4), Math.round(months / 2), Math.round(3 * months / 4), months]) {
        context.fillText(`${month}m`, x(month), bottom + 15);
        context.beginPath(); context.moveTo(x(month), margin.top); context.lineTo(x(month), bottom); context.stroke();
      }
      for (const scenario of scenarios) {
        const color = palette[scenario.name];
        context.beginPath();
        scenario.values.forEach((value, month) => month === 0 ? context.moveTo(x(month), y(value)) : context.lineTo(x(month), y(value)));
        if (scenarios.length === 1) {
          context.lineTo(x(months), bottom); context.lineTo(x(0), bottom); context.closePath();
          const fill = context.createLinearGradient(0, margin.top, 0, bottom);
          fill.addColorStop(0, '#46e6b952'); fill.addColorStop(1, '#46e6b908');
          context.fillStyle = fill; context.fill();
          context.beginPath();
          scenario.values.forEach((value, month) => month === 0 ? context.moveTo(x(month), y(value)) : context.lineTo(x(month), y(value)));
        }
        context.lineWidth = scenario.name === 'Base' ? 2.6 : 1.7;
        context.strokeStyle = color; context.stroke();
      }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    resize();
    return () => observer.disconnect();
  }, [scenarios, months]);
  return <figure className="cash-chart"><canvas ref={canvas} role="img" aria-label={`${months}-month cumulative cash. ${scenarios.map((scenario) => `${scenario.name} ends at ${dollars(scenario.cumulative)}`).join('. ')}.`} />{scenarios.length > 1 && <figcaption>{scenarios.map((scenario) => <span key={scenario.name}><i style={{ background: palette[scenario.name] }} />{scenario.name}</span>)}</figcaption>}</figure>;
}

function RankingTable({ items, open }) {
  return <div className="table-wrap rankings-wrap"><table className="ranking-table"><thead><tr><th scope="col">#</th><th scope="col">Opportunity</th><th scope="col">Startup cash</th><th scope="col">Score</th></tr></thead><tbody>
    {items.map((item, index) => <tr key={item.id}>
      <td><span className="rank">{index + 1}</span></td><th scope="row"><button className="table-link" onClick={() => open(item.id)}>{item.title}</button><small>{item.caption}</small></th>
      <td className="range">{cashRange(item.cash)}</td><td className="score">{item.score}<small>{item.fits ? 'Within budget' : 'Over budget'}</small></td>
    </tr>)}
  </tbody></table></div>;
}

function OpportunityDetail({ item, onModel, focusVersion }) {
  const section = useRef(null);
  useEffect(() => {
    if (focusVersion) section.current.focus();
  }, [focusVersion]);
  return <article className="panel detail" aria-label={item.title} ref={section} tabIndex={-1}>
    <div className="section-heading"><div><h2>{item.title}</h2><p>{item.summary}</p></div><button className="primary" onClick={onModel}>Model this opportunity <ArrowRight size={16} /></button></div>
    <div className="rating-bars">{criteria.map((label, index) => <div key={label}><span>{label}</span><meter max="100" value={item.locationRatings[index]} aria-label={label} /><strong>{item.locationRatings[index]}</strong></div>)}</div>
    <h3>Estimated startup cash by line item</h3>
    <div className="table-wrap"><table className="cost-table"><thead><tr><th scope="col">Cost / basis</th><th scope="col">Lean</th><th scope="col">Base</th><th scope="col">High</th></tr></thead><tbody>
      {item.costs.map((cost) => <tr key={cost.label}><th scope="row">{cost.label}<small>{cost.note}</small></th><td>{dollars(cost.low)}</td><td>{dollars(cost.base)}</td><td>{dollars(cost.high)}</td></tr>)}
      <tr className="total"><th scope="row">Total initial cash</th><td>{dollars(item.cash.low)}</td><td>{dollars(item.cash.base)}</td><td>{dollars(item.cash.high)}</td></tr>
    </tbody></table></div>
    <div className="two-columns detail-bottom"><section><h3>Verify before committing cash</h3><ul>{item.gates.map((line) => <li key={line}>{line}</li>)}</ul></section><section><h3>How to grow</h3><ul>{item.growth.map((line) => <li key={line}>{line}</li>)}</ul></section></div>
    <Sources items={item.evidence} />
  </article>;
}

function ScenarioLab({ item, input, setInput, result, onReset, onSave, onRestore }) {
  const months = result.scenarios[1].values.length - 1;
  const [storageStatus, setStorageStatus] = useState('');
  return <><Header title="Scenario lab">{item.title} · one unit = {item.unit}. Assumptions are editable.</Header>
    <p className="subtle">Scenario cost basis {item.context}</p>
    {item.screened && <p className="panel detail subtle">The screening case assigns 20% of base launch funding to an editable cash reserve. It starts with a five-month ramp, one-month collections and zero debt and tax entries. Replace these illustrative inputs before using the trial results to commit cash.</p>}
    <div className="metric-grid">
      <Metric label="Conditional trial success" value={result.rate == null ? 'Unavailable' : pct(result.rate)} tone="mint" detail={result.rate == null ? 'Enter a positive price and sales volume.' : `${result.successes.toLocaleString()} of ${samples.toLocaleString()} trials collected revenue, covered costs by month ${months} and kept cash ≥ $0`} />
      <Metric label="Simulated cash shortfall" value={pct(result.shortfall)} tone="amber" detail="Modeled cash dips below $0 at least once" />
      <Metric label={`Median month-${months} cash return`} value={dollars(result.p50)} detail={`P10 ${dollars(result.p10)} · P90 ${dollars(result.p90)}`} />
      <Metric label="Monthly cash break-even" value={result.breakEvenUnits == null ? 'Unavailable' : `${result.breakEvenUnits} units`} detail="At steady collections, including fixed costs, entered debt and tax reserve" />
    </div>
    <div className="two-columns lab-layout"><section className="panel detail"><div className="section-heading"><h2>Model inputs</h2><button className="secondary" onClick={onReset}>Reset inputs</button></div>
      <div className="input-grid">{modelFields.map(({ key, label, unit, min = 0, max }) => <label key={key}>{label}<span className="number-input"><input type="number" value={input[key]} min={min} max={max} step="1" onChange={(event) => {
        const raw = event.target.value;
        setInput({ ...input, [key]: raw });
      }} onBlur={() => setInput({ ...input, [key]: boundInput(input[key], min, max) })} /><em>{unit}</em></span></label>)}</div>
      <p className="subtle">Startup spending excludes the opening reserve. For financed purchases, use the upfront cash you fund and enter loan payments separately. Include owner pay and actual collection terms.</p>
      <div className="hero-actions"><button className="secondary" onClick={() => setStorageStatus(onSave() ? 'Scenario saved on this browser.' : 'Browser storage is unavailable.')}>Save scenario</button><button className="secondary" onClick={() => setStorageStatus(onRestore() ? 'Saved scenario restored.' : 'No saved scenario found.')}>Restore saved scenario</button></div>{storageStatus && <p role="status">{storageStatus}</p>}
    </section><section className="panel detail"><h2>Cumulative cash return</h2><p className="subtle">Relative to initial spending. The opening reserve is available to cover shortages.</p><CashChart scenarios={result.scenarios} />
      <div className="table-wrap"><table className="cost-table"><thead><tr><th scope="col">Case</th><th scope="col">At month {months}</th><th scope="col">Lowest cash</th><th scope="col">Payback</th></tr></thead><tbody>
        {result.scenarios.map((scenario) => <tr key={scenario.name}><th scope="row">{scenario.name}</th><td>{dollars(scenario.cumulative)}</td><td>{dollars(scenario.minimumCash)}</td><td>{scenario.paybackMonth ? `Month ${scenario.paybackMonth}` : Number(input.startup) === 0 ? 'No launch spending' : scenario.receipts > 0 ? 'Beyond horizon' : 'No receipts'}</td></tr>)}
      </tbody></table></div>
      <details><summary>Monthly cash data</summary><div className="table-wrap"><table className="cost-table"><thead><tr><th scope="col">Month</th>{result.scenarios.map(({ name }) => <th scope="col" key={name}>{name}</th>)}</tr></thead><tbody>{result.scenarios[0].values.map((_, month) => <tr key={month}><th scope="row">{month}</th>{result.scenarios.map(({ name, values }) => <td key={name}>{dollars(values[month])}</td>)}</tr>)}</tbody></table></div></details>
    </section></div>
    <section className="panel detail"><h2>How to read the model</h2><p>{samples.toLocaleString()} reproducible trials vary demand (63–133%), pricing (91–108% across the joint draw), costs, startup spending and collections. The input ranges are analyst assumptions. The output frequency is conditional on those ranges. Empirical odds for this specific venture are unavailable.</p><p>The model smooths expected unit volume within each month. Large individual jobs require separate milestone and deposit schedules. Results include entered debt and a simplified tax reserve. Longer scenarios carry steady mature unit economics forward. Recoveries, terminal value, refinancing, and individual tax effects are outside the model.</p></section>
  </>;
}

function TaxPlaybook() {
  const [jurisdiction, setJurisdiction] = useState('All');
  const [search, setSearch] = useState('');
  const [equipment, setEquipment] = useState(100000);
  const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const results = taxItems.filter((item) => {
    if (jurisdiction !== 'All' && item.jurisdiction !== jurisdiction) return false;
    const searchable = [item.title, item.type, item.summary, item.qualifies, item.action, ...item.evidence.map(({ title }) => title)].join(' ').toLowerCase();
    return terms.every((term) => searchable.includes(term));
  });
  return <><Header title="Tax playbook">Federal and California planning based on the March 10, 2026 evidence cutoff. Confirm eligibility and filing decisions with your CPA or enrolled agent.</Header>
    <div className="panel detail section-heading tax-estimate"><div><h2>California manufacturing equipment</h2><p>Illustrative sales/use tax reduction at 3.9375 percentage points on an eligible purchase.</p></div><label>Eligible equipment cost<input type="number" min="0" max="100000000" value={equipment} onChange={(event) => setEquipment(event.target.value === '' ? '' : Math.min(100000000, Math.max(0, Number(event.target.value))))} /></label><strong className="mint">{dollarsAndCents.format(Number(equipment) * 0.039375)}</strong></div>
    <div className="filters"><label>Jurisdiction<select value={jurisdiction} onChange={(event) => setJurisdiction(event.target.value)}>{['All', ...new Set(taxItems.map((item) => item.jurisdiction))].map((value) => <option key={value}>{value}</option>)}</select></label><label>Find a tax item<input type="search" placeholder="Equipment, research, startup…" value={search} onChange={(event) => setSearch(event.target.value)} /></label></div>
    <div className="card-grid">{results.map((item) => <article className="panel detail tax-card" key={item.title}><div className="item-kind">{item.jurisdiction} · {item.type}</div><h2>{item.title}</h2><p>{item.summary}</p><h3>Eligibility</h3><p>{item.qualifies}</p><h3>What to document</h3><p>{item.action}</p><Sources items={item.evidence} /></article>)}{results.length === 0 && <p role="status">No tax items match these filters.</p>}</div>
  </>;
}

function CapitalDesk({ market }) {
  const [available, setAvailable] = useState(100000);
  const [protectedCash, setProtectedCash] = useState(45000);
  const [pilot, setPilot] = useState(15000);
  const [bankYield, setBankYield] = useState(3.5);
  const [federalRate, setFederalRate] = useState(24);
  const [stateRate, setStateRate] = useState(9.3);
  const remaining = available - protectedCash - pilot;
  const change = (setter, limit = 100000000) => (event) => setter(Math.min(limit, Math.max(0, Number(event.target.value))));
  const amount = Math.max(0, remaining);
  const billInterest = amount * market.threeMonth / 400 * (1 - federalRate / 100);
  const bankInterest = amount * ((1 + bankYield / 100) ** 0.25 - 1) * Math.max(0, 1 - (federalRate + stateRate) / 100);
  return <><Header title="Capital allocation">Compare cash preservation, diversification and operating bets. Starting inputs are illustrative allocations.</Header>
    <div className="panel detail"><h2>Plan your capital by purpose</h2><div className="filters"><label>Available capital<input type="number" min="0" value={available} onChange={change(setAvailable)} /></label><label>Tax, payroll, emergency and operating reserve<input type="number" min="0" value={protectedCash} onChange={change(setProtectedCash)} /></label><label>Capital authorized for a pilot<input type="number" min="0" value={pilot} onChange={change(setPilot)} /></label></div><p role="status" className={remaining >= 0 ? 'mint' : 'amber'}>{remaining >= 0 ? `${dollars(remaining)} remains after reserves and pilot capital.` : `${dollars(-remaining)} more capital is required to fund this plan.`}</p></div>
    <div className="metric-grid">{[['3-month Treasury', 'threeMonth'], ['6-month Treasury', 'sixMonth'], ['1-year Treasury', 'oneYear'], ['10-year Treasury', 'tenYear']].map(([label, key]) => <Metric key={key} label={label} value={`${market[key].toFixed(2)}%`} detail={displayDate(market.date)} />)}</div>
    <p className="subtle">Treasury par-yield benchmarks, annualized. Check your bill’s auction, dealer quote, or executed yield for an actual investment. <a href={market.source} target="_blank" rel="noreferrer">U.S. Treasury <ArrowUpRight size={13} /></a></p>
    <section className="panel detail"><h2>Compare three-month after-tax cash yield</h2><p>Illustrative comparison on {dollars(amount)} of unallocated capital. Enter a bank quote and your rates. The Treasury side uses the displayed 3-month par benchmark.</p>
      <div className="filters"><label>Deposit APY (%)<input type="number" min="0" max="100" step="0.01" value={bankYield} onChange={change(setBankYield, 100)} /></label><label>Federal marginal rate (%)<input type="number" min="0" max="70" step="0.1" value={federalRate} onChange={change(setFederalRate, 70)} /></label><label>State marginal rate (%)<input type="number" min="0" max="30" step="0.1" value={stateRate} onChange={change(setStateRate, 30)} /></label></div>
      <p className="mint" role="status">Treasury estimate {dollars(billInterest)} · insured deposit estimate {dollars(bankInterest)}</p><p className="subtle">Assumes U.S. Treasury interest is federally taxable and exempt from state and local income tax. The deposit model compounds the quoted APY for one quarter. Confirm liquidity, insurance limits, rate changes and taxes specific to your account.</p><Sources items={[{ title: 'TreasuryDirect · Tax forms and withholding', url: 'https://www.treasurydirect.gov/marketable-securities/tax-forms-and-withholding/' }]} />
    </section>
    <div className="card-grid">{investmentOptions.map((item) => <article key={item.title} className="panel detail"><h2>{item.title}</h2><dl className="investment-facts"><div><dt>Entry</dt><dd>{item.entry}</dd></div><div><dt>Horizon</dt><dd>{item.horizon}</dd></div><div><dt>Risk</dt><dd>{item.risk}</dd></div></dl><ul>{item.items.map((line) => <li key={line}>{line}</li>)}</ul><Sources items={item.evidence} /></article>)}</div>
  </>;
}

function RatingReview({ region, updates, addRating, clearRatings }) {
  const [feedback, setFeedback] = useState('');
  const relevant = updates.filter((update) => update.region === region);
  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const source = data.get('source').trim();
    const note = data.get('note').trim();
    if (!source.startsWith('https://') || !note) {
      setFeedback('Enter an HTTPS source and explain the change.');
      return;
    }
    const persisted = addRating({ region, id: data.get('id'), criterion: Number(data.get('criterion')), value: Number(data.get('score')), note, source, date: data.get('date') });
    setFeedback(persisted ? 'Rating applied and saved on this browser.' : 'Rating applied for this session. Browser storage is unavailable.');
  }
  return <section className="panel detail"><h2>Update a rating with evidence</h2><p>{locations[region].name}. Enter your judgment and supporting source. The latest entry for each criterion affects the ranking immediately.</p>
    <form className="rating-form" onSubmit={submit}><label>Opportunity<select name="id">{opportunities.map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}</select></label><label>Criterion<select name="criterion">{criteria.map((name, index) => <option key={name} value={index}>{name}</option>)}</select></label><label>New score<input name="score" type="number" min="0" max="100" required placeholder="0–100" /></label><label>Evidence date<input name="date" type="date" max={cutoff} defaultValue={cutoff} required /></label><label>HTTPS source<input name="source" type="url" maxLength="1500" required placeholder="https://…" /></label><label>Reason for change<input name="note" type="text" maxLength="450" required placeholder="What changed the rating?" /></label><button className="primary" type="submit">Apply rating</button></form>
    {feedback && <p role="status">{feedback}</p>}
    {relevant.length > 0 && <details><summary>Rating history · {relevant.length}</summary><ul>{relevant.toReversed().map((update, index) => <li key={`${update.id}-${index}`}><a href={update.source} target="_blank" rel="noreferrer">{update.date} · {opportunities.find((item) => item.id === update.id).title} · {criteria[update.criterion]} {update.value}</a> — {update.note}</li>)}</ul><button className="secondary" onClick={() => { clearRatings(); setFeedback('Original ratings restored for this market.'); }}>Restore original ratings for this market</button></details>}
  </section>;
}

function ResearchDesk({ briefDate, setBriefDate, ideaDate, followsDevice, setFollowsDevice, market, region, updates, addRating, clearRatings, openDecision }) {
  return <><Header title="Research desk">Read source dates, the basis for each score, and the gaps that can change a decision.</Header>
    <div className="panel detail section-heading"><div><h2>Briefing calendar</h2><p>Ideas for {displayDate(ideaDate)}. {import.meta.env.BASE_URL === '/' ? 'Treasury refresh uses the selected research date.' : 'Treasury uses the latest observation published by the research job.'}</p><label className="checkbox-line"><input type="checkbox" checked={followsDevice} onChange={(event) => setFollowsDevice(event.target.checked)} />Rotate ideas by device date</label></div><form className="date-controls" onSubmit={(event) => { event.preventDefault(); setBriefDate(new FormData(event.currentTarget).get('briefing')); }}><label>Briefing date<input name="briefing" type="date" min="2020-01-01" required defaultValue={briefDate} /></label><button className="secondary" type="submit">Set date</button></form></div>
    <div className="card-grid">{signals.map((signal) => <article className="panel detail" key={signal.title}><div className="item-kind">{signal.publisher} · {displayDate(signal.date)}</div><h2>{signal.title}</h2><strong className="signal-value">{signal.value}</strong><p>{signal.summary}</p><Sources items={[{ title: signal.publisher, url: signal.source }]} /></article>)}</div>
    <div className="panel detail"><h2>Historical survival rates</h2><p>Population benchmarks for employer establishments. The scenario lab measures cash break-even under its own assumptions.</p><div className="card-grid benchmarks">{benchmarks.map((item) => <article key={item.title}><h3>{item.title}</h3><small>{item.period}</small><ul>{item.values.map((value) => <li key={value}>{value}</li>)}</ul><Sources items={[{ title: 'View cohort data', url: item.source }]} /></article>)}</div></div>
    <div className="two-columns"><section className="panel detail"><h2>How rankings change</h2><p>The default score weights are {criteria.map((label, index) => `${label.toLowerCase()} ${weights[index]}%`).join(', ')}. Geography changes inputs. Within-budget candidates rank first. Ties favor lower base startup cash.</p><p>Market release changes are evidence to review. Rating inputs reflect a screening judgment that requires verified local quotes, buyer demand and margin history.</p></section><section className="panel detail"><h2>Source coverage</h2><p>Treasury observation {displayDate(market.date)}{market.retrievedAt ? ` · fetched ${new Date(market.retrievedAt).toLocaleString()}` : ' · verified snapshot'}. Research Updates shows dated data and source checks from the publication job.</p><p>Use the directory to find primary records and public search channels for a specific question.</p><div className="sources"><button type="button" className="secondary" onClick={() => openDecision('Source directory')}>Open source directory <ArrowRight size={15} /></button></div></section></div>
    <RatingReview region={region} updates={updates} addRating={addRating} clearRatings={clearRatings} />
  </>;
}

function App() {
  const [tab, setTab] = useState(currentSection);
  const [ideaStart, setIdeaStart] = useState(null);
  const [decisionMode, setDecisionMode] = useState('Fraud checks');
  const [customScenario, setCustomScenario] = useState(null);
  const [region, setRegion] = useState('inland');
  const [budget, setBudget] = useState(100000);
  const [risk, setRisk] = useState(15);
  const [selectedId, setSelectedId] = useState(null);
  const [focusVersion, setFocusVersion] = useState(0);
  const [override, setOverride] = useState(null);
  const [briefDate, setBriefDate] = useState(cutoff);
  const [followsDevice, setFollowsDevice] = useState(false);
  const [ratingUpdates, setRatingUpdates] = useState(loadRatingUpdates);
  const [market, setMarket] = useState(treasury);
  const [refreshing, setRefreshing] = useState(false);
  const [status, setStatus] = useState('');
  const [sound, setSound] = useState(false);
  const main = useRef(null);
  const research = usePublishedResearch();
  const audio = useRef(null);
  const items = useMemo(() => rank(opportunities, region, budget, risk, ratingUpdates), [region, budget, risk, ratingUpdates]);
  const item = items.find((candidate) => candidate.id === selectedId) ?? items[0];
  const base = useMemo(() => assumptions(item, region), [item, region]);
  const scenarioItem = customScenario?.item ?? { ...item, context: `Inland Empire reference launch costs. Operating preset for ${locations[region].name}.` };
  const input = override ?? customScenario?.inputs ?? base;
  const result = useMemo(() => simulate(normalizeScenario(input)), [input]);
  const ideaDate = followsDevice ? localDate() : briefDate;
  const ideas = dailyIdeas(ideaDate);

  useEffect(() => {
    const restoreRoute = () => { setTab(currentSection()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', restoreRoute);
    return () => window.removeEventListener('hashchange', restoreRoute);
  }, []);

  useEffect(() => {
    if (import.meta.env.BASE_URL === '/') return;
    void research.refresh().then((receipt) => { if (receipt?.treasury) setMarket(receipt.treasury); });
  }, []);

  function saveScenario() {
    try { localStorage.setItem('margin-atlas-scenario-v1', JSON.stringify({ item: scenarioItem, inputs: normalizeScenario(input) })); return true; } catch { return false; }
  }

  function restoreScenario() {
    const saved = readScenario();
    if (!saved) return false;
    setCustomScenario(saved);
    setOverride(null);
    return true;
  }

  function saveRatings(next) {
    setRatingUpdates(next);
    try { localStorage.setItem('margin-atlas-ratings-v1', JSON.stringify(next)); return true; } catch { return false; }
  }

  function playTone() {
    if (!sound || typeof window.AudioContext !== 'function') return;
    const context = audio.current ?? (audio.current = new AudioContext());
    void context.resume().then(() => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine'; oscillator.frequency.setValueAtTime(590, context.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(840, context.currentTime + 0.11);
      gain.gain.setValueAtTime(0.0001, context.currentTime); gain.gain.exponentialRampToValueAtTime(0.035, context.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.14);
      oscillator.connect(gain).connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + 0.15);
    }).catch(() => {});
  }

  function go(next) {
    if (next === 'Idea Universe') setIdeaStart(null);
    setTab(next);
    if (location.hash !== `#${sectionSlug(next)}`) history.pushState(null, '', `#${sectionSlug(next)}`);
    setFocusVersion(0);
    playTone();
    window.scrollTo(0, 0);
    requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
  }

  function openIdeas(start = null) {
    go('Idea Universe');
    setIdeaStart(start);
  }

  function openDecision(mode) {
    setDecisionMode(mode);
    go('Decision lab');
  }

  function modelScreenedIdea(idea) {
    const inputs = screenedIdeaScenario(idea);
    if (!inputs) return;
    setCustomScenario({ inputs, item: { title: idea.title, unit: idea.economics.unit, screened: true, context: `Illustrative ${idea.geography} assumptions. Market selection does not change this transferred case.` } });
    setOverride(null);
    go('Scenario lab');
  }

  function modelOpportunity() {
    if (customScenario) setOverride(null);
    setCustomScenario(null);
    go('Scenario lab');
  }

  function open(id) {
    setSelectedId(id);
    setCustomScenario(null);
    setOverride(null);
    setTab('Opportunities');
    if (location.hash !== '#opportunities') history.pushState(null, '', '#opportunities');
    setFocusVersion((version) => version + 1);
    playTone();
  }

  async function refresh() {
    setRefreshing(true);
    setStatus('Checking the U.S. Treasury…');
    try {
      if (import.meta.env.BASE_URL !== '/') {
        const receipt = await research.refresh();
        if (!receipt?.treasury) throw new Error('No published Treasury observation is available');
        setMarket(receipt.treasury);
        setStatus(`Published Treasury observation ${displayDate(receipt.treasury.date)}. Historical date lookup is available in the local server.`);
        return;
      }
      const response = await fetch(`/api/treasury?date=${encodeURIComponent(briefDate)}`, { signal: AbortSignal.timeout(15000) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? 'Treasury refresh failed.');
      setMarket(payload);
      setStatus(`Treasury refreshed. Observation ${displayDate(payload.date)}.`);
      playTone();
    } catch (error) {
      setStatus(`${error instanceof SyntaxError ? 'A local Treasury endpoint is required.' : error.message} Showing ${displayDate(market.date)} Treasury data.`);
    } finally { setRefreshing(false); }
  }

  return <div className="app-shell">
    <a className="skip-main" href="#main" onClick={(event) => { event.preventDefault(); main.current?.focus(); }}>Skip to main content</a>
    <aside className="sidebar"><button className="brand" onClick={() => go('Overview')}><Compass size={42} strokeWidth={1.65} /><span><strong>Margin Atlas</strong><small>Capital research desk</small></span></button>
      <nav aria-label="App sections">{nav.map(([name, Icon]) => <button key={name} className={name === tab ? 'active' : ''} aria-current={name === tab ? 'page' : undefined} onClick={() => go(name)}><Icon size={22} strokeWidth={1.8} /><span>{name}</span></button>)}</nav>
      <button className="sound" aria-pressed={sound} onClick={() => setSound(!sound)}>{sound ? <Volume2 size={22} /> : <VolumeX size={22} />}<span>Sound {sound ? 'on' : 'off'}</span></button>
    </aside>
    <div className="main-shell"><header className="topbar"><label className="location"><MapPin size={17} /><select aria-label="Market location" value={region} onChange={(event) => { setRegion(event.target.value); if (!customScenario) setOverride(null); }}>{Object.entries(locations).map(([value, { name }]) => <option value={value} key={value}>{name}</option>)}</select></label><div className="snapshot"><span>Research edition · {displayDate(cutoff)}</span><button className="refresh" onClick={refresh} disabled={refreshing}><RefreshCw size={15} className={refreshing ? 'spinning' : ''} />{refreshing ? 'Refreshing' : 'Refresh Treasury'}</button></div></header>
      <main id="main" ref={main} tabIndex={-1} className="main-content">
        {status && <div className="status" role="status">{status}<button aria-label="Dismiss status" onClick={() => setStatus('')}>×</button></div>}
        {tab === 'Overview' && <>
          <section className="hero hero-atlas"><div className="hero-content"><h1>Find the next<br /><em>smart move.</em></h1><p>Screen businesses, research stocks, and underwrite real estate.</p><div className="hero-actions"><button className="primary" onClick={() => openIdeas()}>Explore {expansionCounts.ideas.toLocaleString()} ideas <ArrowRight size={19} /></button><button className="secondary" onClick={() => go('Stock Desk')}>Open stock desk <ArrowRight size={18} /></button><button className="secondary" onClick={() => go('Real Estate')}>Underwrite property <ArrowRight size={18} /></button></div></div></section>
          <div className="overview-signals" aria-label="Research coverage">{[
            ['Ideas screened', expansionCounts.ideas.toLocaleString(), Layers3, 'Idea Universe'], ['Securities covered', expansionCounts.securities, ChartNoAxesCombined, 'Stock Desk'],
            ['AI operating models', expansionCounts.operators, Bot, 'AI Operators'], ['Base-case lowest cash', dollars(result.scenarios[1].minimumCash), Droplet, 'Scenario lab'],
          ].map(([label, value, Icon, destination]) => <button key={label} onClick={() => go(destination)}><Icon size={27} strokeWidth={1.55} /><span><small>{label}</small><strong>{value}</strong></span></button>)}</div>
          <DecisionEntry open={openDecision} />
          <SignalIndex openIdeas={openIdeas} />
          <div className="metric-grid"><Metric label="Ranked opportunities" value={items.length} tone="mint" /><Metric label="Initial cash range" value={`${compact(Math.min(...items.map(({ cash }) => cash.low)))} – ${compact(Math.max(...items.map(({ cash }) => cash.high)))}`} /><Metric label="Base-case launch payback" value={result.scenarios[1].paybackMonth ? `${result.scenarios[1].paybackMonth} months` : 'Beyond horizon'} detail={result.scenarios[1].minimumCash < 0 ? `Cash shortfall ${dollars(-result.scenarios[1].minimumCash)}` : undefined} tone="amber" /><Metric label="Evidence sources" value={allEvidence.size} /></div>
          <div className="overview-layout"><section className="panel ranking-panel"><div className="section-heading"><h2>Opportunity rankings</h2><button className="text-button" onClick={() => go('Opportunities')}>Full breakdown <ChevronRight size={16} /></button></div><RankingTable items={items} open={open} /></section>
            <section className="panel brief"><div className="section-heading"><h2>Daily briefing</h2><button title="Briefing date" className="text-button brief-date" onClick={() => go('Research desk')}>{displayDate(ideaDate).replace(/, \d{4}$/, '')}</button></div><ol className="idea-list">{ideas.map((idea, index) => <li key={idea.title}><span>{index + 1}</span><button onClick={() => go(idea.tab)}><strong>{idea.title}</strong><small>{idea.detail}</small></button></li>)}</ol><div className="chart-preview"><div className="section-heading"><div><h3>Scenario preview</h3><p>{scenarioItem.title} · base case</p></div><button className="icon-button" aria-label="Open scenario lab" onClick={() => go('Scenario lab')}><ChartNoAxesCombined size={19} /></button></div><CashChart scenarios={[result.scenarios[1]]} /></div></section></div>
          <div className="footer-note"><ArrowDownRight size={16} /> Startup budgets and modeled results use editable assumptions. Market changes and outside estimates carry their own source dates.</div>
        </>}
        {tab === 'Idea Universe' && <IdeaDesk key={ideaStart?.id ?? ideaStart?.sector ?? 'all'} start={ideaStart} onModel={modelScreenedIdea} />}
        {tab === 'Stock Desk' && <StockDesk />}
        {tab === 'AI Operators' && <OperatorDesk />}
        {tab === 'Real Estate' && <Suspense fallback={<p role="status">Loading property underwriting…</p>}><RealEstateDesk /></Suspense>}
        {tab === 'Research Updates' && <ResearchOperations research={research} />}
        {tab === 'Decision lab' && <DecisionDesk mode={decisionMode} setMode={setDecisionMode} />}
        {tab === 'Opportunities' && <><Header title="Opportunities">{locations[region].status} Startup ranges use Inland Empire reference budgets. Get local quotes, then edit startup and reserve inputs in the Scenario lab.</Header><div className="filters"><label>Available startup cash<input aria-label="Available startup cash" type="number" min="0" max="10000000" value={budget} onChange={(event) => setBudget(Math.min(10000000, Math.max(0, Number(event.target.value))))} /></label><label>Risk resilience weight · {risk}<input aria-label="Risk resilience weight" type="range" min="5" max="60" value={risk} onChange={(event) => setRisk(Number(event.target.value))} /></label></div><section className="panel ranking-panel"><RankingTable items={items} open={open} /></section><OpportunityDetail item={item} onModel={modelOpportunity} focusVersion={focusVersion} /></>}
        {tab === 'Scenario lab' && <ScenarioLab item={scenarioItem} input={input} setInput={setOverride} result={result} onReset={() => setOverride(null)} onSave={saveScenario} onRestore={restoreScenario} />}
        {tab === 'Tax playbook' && <TaxPlaybook />}
        {tab === 'Capital' && <CapitalDesk market={market} />}
        {tab === 'Research desk' && <ResearchDesk briefDate={briefDate} setBriefDate={setBriefDate} ideaDate={ideaDate} followsDevice={followsDevice} setFollowsDevice={setFollowsDevice} market={market} region={region} updates={ratingUpdates} addRating={(update) => saveRatings([...ratingUpdates, update])} clearRatings={() => saveRatings(ratingUpdates.filter((update) => update.region !== region))} openDecision={openDecision} />}
      </main>
    </div>
  </div>;
}

createRoot(document.getElementById('root')).render(<App />);
