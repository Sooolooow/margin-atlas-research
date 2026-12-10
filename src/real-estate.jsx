import React, { useMemo, useState } from 'react';
import { PropertyWorkspace } from './property-workspace.jsx';
import { ArrowUpRight } from 'lucide-react';
import { displayDate, dollars } from './model.js';
import {
  propertyPresets, qualifyingRentField, realEstateCutoff, realEstateFields, realEstateSources, stressRental, underwriteRental,
} from './real-estate.js';

const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 2 });
const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const money = (amount) => amount == null ? 'Unavailable' : dollars(amount);
const ratio = (amount) => amount == null ? 'Unavailable' : `${amount.toFixed(2)}×`;
const rate = (amount) => amount == null ? 'Unavailable' : percent.format(amount);
const number = (amount) => amount == null ? 'Unavailable' : integer.format(amount);

function Metric({ label, value, detail, tone = '' }) {
  return <div className="metric"><span>{label}</span><strong className={tone}>{value}</strong><small>{detail}</small></div>;
}

function CashLedger({ title, rows }) {
  return <section className="panel detail">
    <h2>{title}</h2>
    <div className="table-wrap">
      <table className="cost-table">
        <thead><tr><th scope="col">Line item</th><th scope="col">Amount</th></tr></thead>
        <tbody>{rows.map(({ label, value, total }) => <tr className={total ? 'total' : undefined} key={label}>
          <th scope="row">{label}</th><td>{money(value)}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </section>;
}

function NumberInput({ field, value, change, finish }) {
  return <label>{field.label}
    <input
      type="number"
      min={field.min}
      max={field.max}
      step={field.step}
      value={value}
      onChange={(event) => change(field.key, event.target.value)}
      onBlur={() => finish(field.key)}
    />
  </label>;
}

function AssumptionEditor({ input, settledInput, update }) {
  const settings = { change: update, finish: (key) => update(key, settledInput[key]) };
  return <div className="card-grid">
    {realEstateFields.map((group) => <section className="panel detail" key={group.title}>
      <h2>{group.title}</h2>
      {group === realEstateFields[2] && <label>Coverage sizing method
        <select value={input.coverageBasis} onChange={(event) => update('coverageBasis', event.target.value)}>
          <option value="net-cash-flow">Property net cash flow ÷ debt service</option>
          <option value="rent-pitia">Qualifying rent ÷ PITIA</option>
        </select>
      </label>}
      <div className="input-grid">{group.fields.map((field) => <NumberInput field={field} value={input[field.key]} key={field.key} {...settings} />)}
        {group === realEstateFields[2] && input.coverageBasis === 'rent-pitia' &&
          <NumberInput field={qualifyingRentField} value={input.qualifyingRentPct} {...settings} />}
      </div>
    </section>)}
    <section className="panel detail">
      <h2>Model mechanics</h2>
      <ul>
        <li>The acquisition loan is modeled as interest-only, fully funded at purchase. Carry covers the entered months, with zero interim rent. Model draw schedules, interim collections and loan extensions separately.</li>
        <li>The new loan is the smallest of appraised value × LTV, coverage capacity, and any additional lender cap entered. The model applies amortizing principal and interest to the refinance loan.</li>
        <li>Net cash flow subtracts management, vacancy, property tax, insurance, HOA, other operations and the annual replacement reserve. The qualifying rent method instead uses entered rent recognition and monthly principal, interest, property tax, insurance, HOA and additional mortgage costs.</li>
        <li>Opening cash reserve at refinance includes the entered months of operating costs, ongoing replacement reserve and financing costs. Verify lender reserve and escrow rules. Count funded reserves once.</li>
        <li>Refinance proceeds add a loan obligation. Compare cash left in the project and recurring cash with both the recovery and monthly income goals. Income tax, depreciation, future sale proceeds and rent appreciation are outside these calculations.</li>
      </ul>
    </section>
  </div>;
}

function RefinanceLedger({ result }) {
  const rows = [
    { label: 'Appraisal × maximum LTV', value: result.ltvCap },
    { label: 'Coverage-driven loan cap', value: result.coverageCap },
    ...(result.input.loanLimit > 0 ? [{ label: 'Additional lender cap', value: result.input.loanLimit }] : []),
    { label: `Modeled loan · ${result.binding} binds`, value: result.refinanceLoan, total: true },
    { label: 'Acquisition loan payoff incl. payoff fee', value: -result.payoff },
    { label: 'Refinance fees', value: -result.refiFees },
    { label: result.netProceeds < 0 ? 'Additional cash to complete payoff' : 'Net proceeds after payoff and fees', value: Math.abs(result.netProceeds), total: true },
    { label: 'Opening reserve funded at refinance', value: result.liquidityReserve },
    { label: result.cashLeft < 0 ? 'Net cash released above cash invested' : 'Cash left invested, including reserves', value: Math.abs(result.cashLeft), total: true },
  ];
  return <CashLedger title="Refinance and cash recovery" rows={rows} />;
}

function OperatingLedger({ result }) {
  return <CashLedger title="Monthly rental cash flow" rows={[
    { label: 'Scheduled rent', value: result.input.grossRent },
    { label: 'Vacancy and credit loss', value: result.collectedRent - result.input.grossRent },
    { label: 'Collected other income', value: result.input.otherIncome },
    { label: 'Effective income', value: result.effectiveIncome, total: true },
    { label: 'Property tax', value: -result.input.annualTax / 12 },
    { label: 'Insurance', value: -result.input.annualInsurance / 12 },
    { label: 'HOA dues', value: -result.input.hoaMonthly },
    { label: 'Utilities and other costs', value: -result.input.annualOtherExpenses / 12 },
    { label: 'Management and repairs', value: -(result.management + result.maintenance) },
    { label: 'Operating income before reserves', value: result.annualNoi / 12, total: true },
    { label: 'Replacement reserve', value: -result.replacementReserve },
    { label: 'Principal, interest and mortgage costs', value: -result.payment - result.monthlyFinancingCosts },
    { label: 'Pre-tax rental cash residual', value: result.residual, total: true },
  ]} />;
}

function AcquisitionLedger({ result }) {
  return <CashLedger title="Cash needed before refinance" rows={[
    { label: 'Purchase price', value: result.input.purchase },
    { label: 'Purchase closing expenses', value: result.purchaseFees },
    { label: 'Rehab budget', value: result.input.rehab },
    { label: 'Rehab contingency', value: result.rehabContingency },
    { label: 'One-time HOA assessment', value: result.input.specialAssessment },
    { label: 'Acquisition financing points', value: result.bridgeOrigination },
    { label: 'Interest paid during hold', value: result.bridgeInterest },
    { label: 'Other carrying expenses', value: result.carry },
    { label: 'Total through stabilization', value: result.allIn, total: true },
    { label: 'Acquisition loan funded', value: -result.acquisitionLoan },
    { label: 'Owner cash at purchase, including assessment', value: result.baselineCashOutlay },
    { label: 'Total owner cash by refinance', value: result.preRefiCash, total: true },
  ]} />;
}

function IncomeGoal({ result }) {
  return <section className="panel detail">
    <h2>Residual income and funding</h2>
    <div className="signal-metrics">
      <div className="signal-metric"><span>Monthly income goal</span><strong>{money(result.input.cashTarget)}</strong></div>
      <div className="signal-metric"><span>Equivalent properties</span><strong>{result.repeatDeals == null ? 'Goal unmet' : number(result.repeatDeals)}</strong></div>
      <div className="signal-metric"><span>Equivalent rental units</span><strong>{result.targetUnits == null ? 'Goal unmet' : number(result.targetUnits)}</strong></div>
      <div className="signal-metric"><span>Annualized cash-on-cash at steady rent</span><strong>{rate(result.cashOnCash)}</strong></div>
    </div>
    <ul>
      <li>Cash-on-cash annualizes monthly residual over cash left invested, including reserves. A nonpositive denominator makes the ratio unavailable.</li>
      <li>Equivalent properties divide the target by positive monthly residual and round up. Buying repeated properties requires independent deals, capital timing and expense data.</li>
      <li>Peak modeled cash tied up across acquisition and refinance is <strong>{money(result.peakCash)}</strong>. Compare against <strong>{money(result.input.availableCash)}</strong> available project cash.</li>
      {result.cashGap > 0 && <li className="amber">The modeled funding gap is <strong>{money(result.cashGap)}</strong> before any costs beyond the assumptions.</li>}
      <li>Break-even scheduled rent at this loan, vacancy and expense mix is <strong>{money(result.breakEvenRent)}</strong> across all units.</li>
    </ul>
  </section>;
}

function StressTable({ cases }) {
  return <section className="panel detail">
    <h2>Stress-test the exit</h2>
    <p>Each case resizes the loan to its LTV or coverage bound. A smaller loan can improve the monthly residual while requiring more owner cash at refinance.</p>
    <div className="table-wrap">
      <table className="cost-table">
        <thead><tr><th scope="col">Change</th><th scope="col">Refi loan</th><th scope="col">Net proceeds</th><th scope="col">Peak cash required</th><th scope="col">Monthly residual</th></tr></thead>
        <tbody>{cases.map(({ name, case: result }) => <tr key={name}>
          <th scope="row">{name}{result.bridgeTimingRisk && ' · Maturity reached'}</th>
          <td>{money(result.refinanceLoan)}</td><td className={result.netProceeds < 0 ? 'amber' : undefined}>{money(result.netProceeds)}</td>
          <td>{money(result.peakCash)}</td><td className={result.residual < 0 ? 'amber' : undefined}>{money(result.residual)}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </section>;
}

const presetCases = Object.entries(propertyPresets).map(([id, property]) => ({ id, property, result: underwriteRental(property.input) }));

export function RealEstateDesk() {
  const [preset, setPreset] = useState('duplex');
  const [input, setInput] = useState(propertyPresets.duplex.input);
  const property = propertyPresets[preset];
  const cases = useMemo(() => stressRental(input), [input]);
  const result = cases[0].case;

  function loadPreset(id) {
    setPreset(id);
    setInput(propertyPresets[id].input);
  }

  function update(key, value) {
    setInput((before) => ({ ...before, [key]: value }));
  }

  return <>
    <header className="page-heading">
      <h1>Real estate underwriting</h1>
      <p>Compare a duplex, detached rental, HOA condo and six-unit property. Model a buy, rehab, rent and refinance cycle with editable costs, coverage and rent assumptions.</p>
    </header>
    <div className="panel detail">
      <div className="filters">
        <label>Property example
          <select value={preset} onChange={(event) => loadPreset(event.target.value)}>
            {Object.entries(propertyPresets).map(([id, value]) => <option key={id} value={id}>{value.title}</option>)}
          </select>
        </label>
        <button type="button" className="secondary" onClick={() => loadPreset(preset)}>Reset property assumptions</button>
      </div>
      <p>{property.description} Opening figures are illustrative. Use signed loan terms, actual rents, inspection results and address-specific costs for a live deal.</p>
    </div>
    <div className="metric-grid">
      <Metric label="Peak owner cash required" value={money(result.peakCash)} detail={result.cashGap > 0 ? `${money(result.cashGap)} above available cash` : 'Within the entered cash budget'} tone={result.cashGap > 0 ? 'amber' : 'mint'} />
      <Metric label="Modeled refinance loan" value={money(result.refinanceLoan)} detail={result.hasRefinance ? `${result.binding} binds · Coverage ${ratio(result.refiCoverage)}` : 'No loan size at this coverage and LTV'} />
      <Metric label={result.netProceeds < 0 ? 'Cash required for payoff' : 'Net cash released at refinance'} value={money(Math.abs(result.netProceeds))} detail="After acquisition payoff and refi fees" tone={result.netProceeds < 0 ? 'amber' : 'mint'} />
      <Metric label="Monthly rental cash residual" value={money(result.residual)} detail="After debt and replacement reserve, before income tax" tone={result.residual < 0 ? 'amber' : 'mint'} />
    </div>
    {!result.hasRefinance && <p className="panel detail" role="status">The model shows zero refinance capacity. The residual assumes any bridge balance is retired in cash.</p>}
    {result.bridgeTimingRisk && <p className="panel detail amber" role="status">The planned refinance reaches or exceeds the acquisition loan maturity. Price and verify an extension or another payoff path with the actual lender.</p>}
    <div className="card-grid">
      <AcquisitionLedger result={result} />
      <RefinanceLedger result={result} />
      <OperatingLedger result={result} />
      <IncomeGoal result={result} />
    </div>
    <AssumptionEditor input={input} settledInput={result.input} update={update} />
    <PropertyWorkspace preset={preset} input={result.input} onLoad={(scenario) => { setPreset(scenario.preset); setInput(scenario.input); }}
      onApplyRentRoll={({ units, grossRent, vacancyPct }) => setInput((before) => ({ ...before, units, grossRent, vacancyPct }))} />
    <StressTable cases={cases} />
    <section className="panel detail">
      <h2>Compare the four starting examples</h2>
      <p>These figures use each preset’s original assumptions. Select a row to load and edit that case.</p>
      <div className="table-wrap">
        <table className="cost-table">
          <thead><tr><th scope="col">Property</th><th scope="col">Peak cash</th><th scope="col">Stabilized cap rate</th><th scope="col">Net refi proceeds</th><th scope="col">Monthly residual</th></tr></thead>
          <tbody>{presetCases.map(({ id, property: example, result: starting }) => <tr key={id}>
            <th scope="row"><button className="table-link" onClick={() => loadPreset(id)}>{example.title}</button></th>
            <td>{money(starting.peakCash)}</td><td>{rate(starting.capRate)}</td><td>{money(starting.netProceeds)}</td><td>{money(starting.residual)}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </section>
    <div className="two-columns">
      <section className="panel detail">
        <h2>Clear these gates before committing</h2>
        <ul>{property.checks.map((check) => <li key={check}>{check}</li>)}</ul>
        <p>Confirm eligibility, verified rent, appraised value, loan fees, title seasoning, lender rate floor, appraisal conditions and lock duration before committing to a refinance. The coverage calculations provide a planning screen. Agency single-family refinance eligibility depends on separate borrower and property rules.</p>
      </section>
      <section className="panel detail">
        <h2>Borrowing and tax records</h2>
        <p>Document the use of refinance proceeds before transferring them. Maintain the property’s basis, rehab records, rental expenses, and the loan and interest records. Ask your tax adviser to determine interest tracing, depreciation, and any personal-use, loss, and disposition effects for your facts.</p>
      </section>
    </div>
    <section className="panel detail">
      <h2>Official financing, tax and rental references</h2>
      <p>Research through {displayDate(realEstateCutoff)}.</p>
      <ul>{realEstateSources.map((source) => <li key={source.url}>
        <strong>{source.title} · {source.date}</strong> <span>{source.note}</span>
        <div className="sources"><a href={source.url} target="_blank" rel="noreferrer">View source <ArrowUpRight aria-hidden="true" size={13} /></a></div>
      </li>)}</ul>
    </section>
  </>;
}
