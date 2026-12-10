import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { dollars } from './model.js';
import { propertyPresets } from './real-estate.js';
import {
  comparePropertyScenarios, deviceSourceDate, exportRentRollCsv, exportScenarioComparisonCsv, maxRentRollBytes, propertyStorageKey,
  readPropertyLibrary, rentRollSupportsInput, rentRollTransfer, sampleRentRollCsv, savePropertyScenario, verifyRentRoll, writePropertyLibrary,
} from './property-workspace.js';

const maxCompare = 4;
const twoDecimals = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const exactDollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const fmtPct = (value) => `${twoDecimals.format(value)}%`;
const ratio = (value) => value == null ? 'Unavailable' : `${value.toFixed(2)}×`;
const difference = (value) => value >= 0 ? `+${dollars(value)}` : dollars(value);

function browserStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

function downloadCsv(text, filename) {
  const file = new Blob(['\uFEFF', text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const anchor = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function sourceLabel(record) {
  if (!record?.sourceDates.length) return 'Undated source';
  if (record.sourceDates.length === 1) return record.sourceDates[0];
  return `${record.sourceDates[0]} to ${record.sourceDates.at(-1)} · ${record.sourceDates.length} source dates`;
}

function sourceTime(timestamp) {
  return timestamp.replace('T', ' ').replace(/\.\d{3}Z$/, ' UTC');
}

function CompareTable({ rows, onExport }) {
  const [current, ...selected] = rows;
  const positive = selected.filter((row) => row.base.residual > 0);
  const leader = positive.reduce((best, row) => !best || row.base.residual > best.base.residual ? row : best, null);
  return <section className="panel detail" aria-labelledby="property-comparison-title">
    <div className="section-heading">
      <div><h2 id="property-comparison-title">Compare property scenarios</h2><p>Compare saved assumptions with the model currently in the editor.</p></div>
      <button type="button" className="secondary" onClick={onExport}><Download size={15} aria-hidden="true" /> Export comparison CSV</button>
    </div>
    {leader && <p>
      <strong>{leader.item.name}</strong> has {dollars(leader.base.residual)}/mo in modeled residual
      {' '}({difference(leader.base.residual - current.base.residual)} vs current).
      {' '}Peak cash changes by {difference(leader.base.peakCash - current.base.peakCash)}.
    </p>}
    <div className="table-wrap">
      <table className="cost-table">
        <thead><tr>
          <th scope="col">Scenario</th><th scope="col">Peak cash / gap</th><th scope="col">Net refinance</th>
          <th scope="col">Loan coverage</th><th scope="col">Monthly residual</th><th scope="col">Downside peak cash</th>
        </tr></thead>
        <tbody>{rows.map(({ item, base, downside }) => <tr key={item.id}>
          <th scope="row">{item.name}<br /><small>{numberOfUnits(base.input.units)} · {dollars(base.input.grossRent)} rent</small></th>
          <td>{dollars(base.peakCash)}<br /><small>Gap {dollars(base.cashGap)}</small></td>
          <td className={base.netProceeds < 0 ? 'amber' : undefined}>{dollars(base.netProceeds)}</td>
          <td>{ratio(base.refiCoverage)}<br /><small>{base.binding} binds</small></td>
          <td className={base.residual < 0 ? 'amber' : undefined}>{dollars(base.residual)}</td>
          <td>{dollars(downside.peakCash)}{downside.bridgeTimingRisk && <><br /><small>Bridge matures</small></>}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </section>;
}

function numberOfUnits(units) {
  return `${units} ${units === 1 ? 'unit' : 'units'}`;
}

function RentRollEditor({ activeInput, onTransfer }) {
  const [fileState, setFileState] = useState(null);
  const [basis, setBasis] = useState('in-place');
  const [acknowledged, setAcknowledged] = useState(false);
  const [status, setStatus] = useState('');
  const readId = useRef(0);
  const review = fileState?.review;
  const summary = review?.summary;
  const mode = summary?.missingVacantEstimates ? 'in-place' : basis;
  const suggested = review?.valid ? rentRollTransfer(review, mode, activeInput.vacancyPct, fileState.importedAt, fileState.importedAt) : null;

  async function inspectFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const request = ++readId.current;
    setFileState(null);
    setAcknowledged(false);
    setBasis('in-place');
    setStatus('Reading the local CSV…');
    try {
      if (file.size > maxRentRollBytes) throw new Error('Choose a CSV file no larger than 512 KB.');
      const text = await file.text();
      if (request !== readId.current) return;
      const imported = new Date();
      const importedAt = imported.toISOString();
      const result = verifyRentRoll(text, deviceSourceDate(imported));
      setFileState({ review: result, filename: file.name, importedAt });
      setStatus(result.valid ? 'CSV validated. Review the figures before transferring them.' : 'The CSV needs corrections before transfer.');
    } catch (error) {
      if (request === readId.current) setStatus(error instanceof Error ? error.message : 'The CSV could not be read.');
    }
  }

  function transfer() {
    if (!acknowledged || !review?.valid) return;
    const appliedAt = new Date().toISOString();
    const next = rentRollTransfer(review, mode, activeInput.vacancyPct, fileState.importedAt, appliedAt);
    if (!next) {
      setStatus('There was a problem transferring the reviewed rental assumptions.');
      return;
    }
    onTransfer(next);
    setAcknowledged(false);
    setStatus(`Transferred ${numberOfUnits(next.figures.units)}, ${exactDollars.format(next.figures.grossRent)} scheduled monthly rent and ${fmtPct(next.figures.vacancyPct)} vacancy.`);
  }

  return <section className="panel detail" aria-labelledby="rent-roll-title">
    <div className="section-heading">
      <div><h2 id="rent-roll-title">Validate a rent roll</h2><p>Review a local CSV and transfer reconciled rent and occupancy into this scenario.</p></div>
      <button type="button" className="secondary" onClick={() => downloadCsv(sampleRentRollCsv, 'margin-atlas-rent-roll-sample.csv')}>
        <FileSpreadsheet size={15} aria-hidden="true" /> Download sample CSV
      </button>
    </div>
    <p>Use columns <strong>unit_id</strong>, <strong>occupancy</strong>, <strong>monthly_rent</strong>, plus optional <strong>market_rent</strong> and <strong>source_date</strong>. Enter occupied or vacant. A vacant rent estimate is used only to model potential rent. Use unit IDs without tenant names.</p>
    <div className="filters"><label>Local rent-roll CSV<input aria-label="Local rent-roll CSV" type="file" accept=".csv,text/csv" onChange={inspectFile} /></label></div>
    {status && <p role="status">{status}</p>}
    {review && !review.valid && <ul aria-label="Rent roll validation errors">{review.errors.map((error) => <li className="amber" key={error}>{error}</li>)}</ul>}
    {summary && <>
      <p><strong>{fileState.filename}</strong> · Imported {sourceTime(fileState.importedAt)}. Source dated {sourceLabel(summary)} · {summary.datedRows} of {summary.units} units dated.</p>
      <div className="signal-metrics">
        <div className="signal-metric"><span>Physical vacancy</span><strong>{summary.vacant} / {summary.units}</strong><small>{fmtPct(summary.physicalVacancyPct)} of units</small></div>
        <div className="signal-metric"><span>In-place scheduled rent</span><strong>{exactDollars.format(summary.occupiedRent)}</strong><small>Occupied units only, before collection losses</small></div>
        <div className="signal-metric"><span>Potential rent with supplied estimates</span><strong>{exactDollars.format(summary.potentialRent)}</strong><small>{fmtPct(summary.economicVacancyPct)} known rent share vacant</small></div>
      </div>
      {review.warnings.length > 0 && <ul aria-label="Rent roll review notes">{review.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>}
      <details>
        <summary>Review {numberOfUnits(summary.units)} and their source dates</summary>
        <div className="table-wrap">
          <table className="cost-table">
            <thead><tr><th scope="col">Unit</th><th scope="col">Occupancy</th><th scope="col">In-place rent</th><th scope="col">Market estimate</th><th scope="col">Source date</th></tr></thead>
            <tbody>{review.rows.map((row) => <tr key={row.unitId}>
              <th scope="row">{row.unitId}</th><td>{row.occupancy}</td><td>{row.monthlyRent == null ? '—' : exactDollars.format(row.monthlyRent / 100)}</td>
              <td>{row.estimatedRent == null ? '—' : exactDollars.format(row.estimatedRent / 100)}</td><td>{row.sourceDate ?? 'Undated'}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </details>
      <div className="filters">
        <label>Transfer rent basis
          <select value={mode} onChange={(event) => { setBasis(event.target.value); setAcknowledged(false); }}>
            <option value="in-place">In-place scheduled rent, vacant units excluded</option>
            <option value="full-occupancy" disabled={summary.missingVacantEstimates > 0}>Full-occupancy rents with current vacancy assumption</option>
          </select>
        </label>
        <button type="button" className="secondary" onClick={() => downloadCsv(exportRentRollCsv(review), 'margin-atlas-reviewed-rent-roll.csv')}>
          <Download size={15} aria-hidden="true" /> Export reviewed rent roll
        </button>
      </div>
      {suggested && <p>
        Transfer preview places <strong>{exactDollars.format(suggested.figures.grossRent)}</strong> in scheduled monthly rent
        {' '}and <strong>{fmtPct(suggested.figures.vacancyPct)}</strong> in vacancy. The rent remaining before other income and expenses is
        {' '}<strong>{exactDollars.format(suggested.figures.grossRent * (1 - suggested.figures.vacancyPct / 100))}</strong>.
        {' '}{mode === 'in-place' ? 'Vacant rent is already excluded. Enter a collection-loss adjustment separately when underwriting.' : 'The existing vacancy assumption remains the input. Confirm the vacant-unit estimates with comparable leases.'}
      </p>}
      <label className="checkbox-line"><input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} /> I reviewed the rent totals, vacancy basis and source dates.</label>
      <p className="subtle">Validation checks the CSV structure, values, dates and arithmetic. Match the entries against leases, payments, legal unit count and permitted rent before using them for a purchase or refinance.</p>
      <button type="button" className="primary" onClick={transfer} disabled={!acknowledged || !suggested}>Use reviewed rent in model</button>
    </>}
  </section>;
}

export function PropertyWorkspace({ preset, input, onLoad, onApplyRentRoll }) {
  const [library, setLibrary] = useState(() => readPropertyLibrary(browserStorage()));
  const [name, setName] = useState('');
  const [loaded, setLoaded] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [removeId, setRemoveId] = useState(null);
  const [provenance, setProvenance] = useState(null);
  const [status, setStatus] = useState('');
  const recent = useMemo(() => [...library.scenarios].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [library.scenarios]);
  const activeSource = rentRollSupportsInput(provenance, input) ? provenance : null;
  const selected = useMemo(() => selectedIds.flatMap((id) => recent.find((item) => item.id === id) ?? []), [recent, selectedIds]);
  const comparison = useMemo(() => selected.length ? comparePropertyScenarios([
    { id: 'current-model', name: 'Current editor', preset, input, createdAt: '', updatedAt: '', rentRoll: activeSource },
    ...selected,
  ]) : [], [input, preset, selected, activeSource]);

  useEffect(() => {
    function sync(event) {
      if (event.key === propertyStorageKey || event.key === null) {
        setLibrary((current) => current.status === 'ready' ? readPropertyLibrary(browserStorage()) : current);
      }
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  function commit(change) {
    const storage = browserStorage();
    const current = library.status === 'ready' ? readPropertyLibrary(storage) : library;
    const source = current.status === 'ready' ? current.scenarios : library.scenarios;
    const updated = change(source);
    const stored = current.status === 'ready' && writePropertyLibrary(storage, updated.scenarios);
    setLibrary({ scenarios: updated.scenarios, status: stored ? 'ready' : current.status === 'invalid' ? 'invalid' : 'unavailable' });
    return { ...updated, stored };
  }

  function save(event, replace = false) {
    event?.preventDefault();
    try {
      const now = new Date().toISOString();
      const id = globalThis.crypto?.randomUUID?.() ?? `property-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const result = commit((scenarios) => {
        if (replace && !scenarios.some((item) => item.id === loaded?.id && item.updatedAt === loaded.updatedAt)) {
          throw new Error('The loaded scenario has changed in storage. Load its current version before updating.');
        }
        return savePropertyScenario(scenarios, { name, preset, input, rentRoll: activeSource, id, now, replaceId: replace ? loaded.id : null });
      });
      setLoaded(result.item);
      setName(result.item.name);
      setStatus(`${replace ? 'Updated' : 'Saved'} “${result.item.name}” ${result.stored ? 'in this browser.' : 'for this session.'}`);
    } catch (error) {
      setStatus(error.message);
    }
  }

  function load(item) {
    onLoad(item);
    setName(item.name);
    setLoaded(item);
    setProvenance(item.rentRoll);
    setStatus(`Loaded “${item.name}” into the property editor.`);
  }

  function remove(item) {
    try {
      const result = commit((scenarios) => {
        if (!scenarios.some(({ id, updatedAt }) => item.id === id && item.updatedAt === updatedAt)) {
          throw new Error('That scenario changed in storage. Review the current library before removing it.');
        }
        return { scenarios: scenarios.filter(({ id }) => id !== item.id) };
      });
      setRemoveId(null);
      if (loaded?.id === item.id) setLoaded(null);
      setSelectedIds((ids) => ids.filter((id) => id !== item.id));
      setStatus(`Removed “${item.name}” ${result.stored ? 'from this browser’s library.' : 'from the session library.'}`);
    } catch (error) {
      setStatus(error.message);
    }
  }

  function toggle(item) {
    setSelectedIds((ids) => {
      const available = ids.filter((id) => recent.some((row) => row.id === id));
      if (available.includes(item.id)) return available.filter((id) => id !== item.id);
      return available.length < maxCompare ? [...available, item.id] : available;
    });
  }

  function receiveRentRoll({ figures, provenance: source }) {
    onApplyRentRoll(figures);
    setProvenance(source);
  }

  return <>
    <section className="panel detail" aria-labelledby="property-workspace-title">
      <h2 id="property-workspace-title">Property scenario library</h2>
      <p>Save named cases and compare up to {maxCompare} with the current editor. Cases stay in this browser. Export a comparison before moving devices or clearing browser data.</p>
      {library.status !== 'ready' && <p className="amber">{library.status === 'invalid'
        ? 'Stored records could not be validated. New work is available for this session and you can export it.'
        : 'Browser storage is unavailable. New work is available for this session and you can export it.'}</p>}
      <form className="filters" onSubmit={save}>
        <label>Scenario name<input type="text" value={name} maxLength={72} onChange={(event) => setName(event.target.value)} required placeholder="e.g. Duplex · offer with larger reserve" /></label>
        <button type="submit" className="primary">Save as new scenario</button>
        {loaded && <button type="button" className="secondary" onClick={() => save(null, true)}>Update loaded scenario</button>}
      </form>
      {activeSource && <p>Current rent basis carries local CSV source dates {sourceLabel(activeSource)}. Applied {sourceTime(activeSource.appliedAt)}.</p>}
      {provenance && !activeSource && <p>The editor’s rent or vacancy figures changed after transfer. Saved results will use the edited inputs.</p>}
      {status && <p role="status">{status}</p>}
      {recent.length > 0 && <div className="table-wrap"><table className="cost-table">
        <thead><tr><th scope="col">Scenario</th><th scope="col">Updated</th><th scope="col">Compare</th><th scope="col">Actions</th></tr></thead>
        <tbody>{recent.map((item) => <tr key={item.id}>
          <th scope="row">{item.name}<br /><small>{propertyPresets[item.preset].title}{item.rentRoll ? ` · Rent source ${sourceLabel(item.rentRoll)}` : ''}</small></th>
          <td><time dateTime={item.updatedAt}>{sourceTime(item.updatedAt)}</time></td>
          <td><input type="checkbox" aria-label={`Compare ${item.name}`} checked={selectedIds.includes(item.id)}
            disabled={selected.length >= maxCompare && !selectedIds.includes(item.id)} onChange={() => toggle(item)} /></td>
          <td>{removeId === item.id
            ? <><button type="button" className="secondary" onClick={() => remove(item)}>Confirm remove</button> <button type="button" className="text-button" onClick={() => setRemoveId(null)}>Cancel</button></>
            : <><button type="button" className="table-link" aria-label={`Load ${item.name}`} onClick={() => load(item)}>Load</button> <button type="button" className="text-button" aria-label={`Remove ${item.name}`} onClick={() => setRemoveId(item.id)}>Remove</button></>}
          </td>
        </tr>)}</tbody>
      </table></div>}
      {recent.length === 0 && <p className="subtle">Save the current assumptions to start the library.</p>}
    </section>
    {comparison.length > 0 && <CompareTable rows={comparison} onExport={() => downloadCsv(exportScenarioComparisonCsv(comparison), 'margin-atlas-property-comparison.csv')} />}
    <RentRollEditor activeInput={input} onTransfer={receiveRentRoll} />
    <p className="subtle">The latest accepted rent-roll source date is this device’s current date ({deviceSourceDate()}). Import, transfer and scenario save times are recorded separately in UTC.</p>
  </>;
}
