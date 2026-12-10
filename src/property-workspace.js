import { propertyPresets, stressRental, underwriteRental } from './real-estate.js';

export const propertyStorageKey = 'margin-atlas-property-scenarios-v1';
export const maxPropertyScenarios = 60;
export const maxRentRollBytes = 512 * 1024;
const maxUnits = 100;
const maxMonthlyRentCents = 1e9;
const maxNameLength = 72;

const strictDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const strictTimestamp = (value) => typeof value === 'string' && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
const nameKey = (value) => value.normalize('NFKC').toLowerCase();
const tidyName = (value) => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';

export function deviceSourceDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function acceptedProvenance(record) {
  if (!record || !['in-place', 'full-occupancy'].includes(record.basis) || !strictTimestamp(record.importedAt) ||
    !strictTimestamp(record.appliedAt) || record.appliedAt < record.importedAt || !Array.isArray(record.sourceDates)) return null;
  const { basis, importedAt, appliedAt, sourceDates, units, grossRent, vacancyPct, datedRows } = record;
  const sourceDateLimit = record.sourceDateLimit ?? importedAt.slice(0, 10);
  const latestPlausibleLocalDay = new Date(Date.parse(importedAt) + 14 * 3600000).toISOString().slice(0, 10);
  if (!strictDate(sourceDateLimit) || sourceDateLimit > latestPlausibleLocalDay ||
    !sourceDates.every((date) => strictDate(date) && date <= sourceDateLimit)) return null;
  if (!Number.isInteger(units) || units < 1 || units > maxUnits || !Number.isInteger(datedRows) || datedRows < 0 || datedRows > units ||
    !Number.isFinite(grossRent) || grossRent < 0 || grossRent > maxMonthlyRentCents / 100 ||
    !Number.isFinite(vacancyPct) || vacancyPct < 0 || vacancyPct > 100) return null;
  const suppliedDates = [...new Set(sourceDates)].sort();
  if (suppliedDates.length > datedRows || (datedRows > 0 && suppliedDates.length === 0)) return null;
  return { basis, importedAt, appliedAt, sourceDates: suppliedDates, sourceDateLimit, units, grossRent, vacancyPct, datedRows };
}

export function rentRollSupportsInput(provenance, input) {
  return Boolean(provenance && provenance.units === input.units &&
    Math.abs(provenance.grossRent - input.grossRent) < 0.000001 && Math.abs(provenance.vacancyPct - input.vacancyPct) < 0.000001);
}

function sanitizeScenario(record) {
  if (!record || typeof record.id !== 'string' || !/^[a-z0-9-]{1,64}$/i.test(record.id) ||
    !Object.hasOwn(propertyPresets, record.preset) || !strictTimestamp(record.createdAt) ||
    !strictTimestamp(record.updatedAt) || record.updatedAt < record.createdAt || !record.input || typeof record.input !== 'object') return null;
  const name = tidyName(record.name);
  if (!name || name.length > maxNameLength) return null;
  const input = underwriteRental(record.input).input;
  const exactInput = Object.entries(input).every(([key, value]) => record.input[key] === value);
  if (!exactInput) return null;
  const source = acceptedProvenance(record.rentRoll);
  const rentRoll = rentRollSupportsInput(source, input) ? source : null;
  return { id: record.id, name, preset: record.preset, input, createdAt: record.createdAt, updatedAt: record.updatedAt, rentRoll };
}

export function readPropertyLibrary(storage) {
  try {
    if (!storage) return { scenarios: [], status: 'unavailable' };
    const stored = storage.getItem(propertyStorageKey);
    if (stored === null) return { scenarios: [], status: 'ready' };
    const saved = JSON.parse(stored);
    if (saved?.version !== 1 || !Array.isArray(saved.scenarios) || saved.scenarios.length > maxPropertyScenarios) {
      return { scenarios: [], status: 'invalid' };
    }
    const scenarios = saved.scenarios.map(sanitizeScenario);
    if (scenarios.some((item) => item === null) ||
      new Set(scenarios.map(({ id }) => id)).size !== scenarios.length ||
      new Set(scenarios.map(({ name }) => nameKey(name))).size !== scenarios.length) {
      return { scenarios: [], status: 'invalid' };
    }
    return { scenarios, status: 'ready' };
  } catch (error) {
    return { scenarios: [], status: error instanceof SyntaxError ? 'invalid' : 'unavailable' };
  }
}

export function writePropertyLibrary(storage, scenarios) {
  try {
    if (!storage) return false;
    storage.setItem(propertyStorageKey, JSON.stringify({ version: 1, scenarios }));
    return true;
  } catch {
    return false;
  }
}

export function savePropertyScenario(scenarios, { name, preset, input, id, now, rentRoll, replaceId = null }) {
  const cleanName = tidyName(name);
  if (!cleanName || cleanName.length > maxNameLength) throw new Error('Give the scenario a name from 1 to 72 characters.');
  const existing = replaceId ? scenarios.find((item) => item.id === replaceId) : null;
  if (replaceId && !existing) throw new Error('The scenario to update is unavailable.');
  if (!existing && scenarios.length >= maxPropertyScenarios) throw new Error('Export or remove a scenario before saving more.');
  if (scenarios.some((item) => item.id !== replaceId && nameKey(item.name) === nameKey(cleanName))) {
    throw new Error('A scenario already uses that name. Choose a different name or update the loaded scenario.');
  }
  if (!existing && scenarios.some((item) => item.id === id)) throw new Error('The scenario ID is already in use. Try again.');
  const candidate = sanitizeScenario({
    id: existing?.id ?? id,
    name: cleanName,
    preset,
    input: underwriteRental(input).input,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    rentRoll,
  });
  if (!candidate) throw new Error('The scenario could not be saved with these inputs.');
  return {
    item: candidate,
    scenarios: existing ? scenarios.map((item) => item.id === existing.id ? candidate : item) : [candidate, ...scenarios],
  };
}

function readCsv(text) {
  const csv = text.replace(/^\uFEFF/, '');
  const records = [];
  let row = [];
  let field = '';
  let state = 'field';

  function finishField() {
    row.push(field);
    field = '';
    state = 'field';
  }

  function finishRow() {
    finishField();
    if (row.length > 1 || row[0].trim() !== '') records.push(row);
    row = [];
  }

  for (let index = 0; index < csv.length; index += 1) {
    const char = csv[index];
    if (state === 'quoted') {
      if (char !== '"') field += char;
      else if (csv[index + 1] === '"') {
        field += '"';
        index += 1;
      } else state = 'closed';
      continue;
    }

    if (char === ',') finishField();
    else if (char === '\r' || char === '\n') {
      finishRow();
      if (char === '\r' && csv[index + 1] === '\n') index += 1;
    } else if (char === '"' && state === 'field' && field === '') state = 'quoted';
    else if (char === '"' || state === 'closed') throw new Error(`CSV record ${records.length + 1} has an unexpected quote or character after a quoted field.`);
    else field += char;
  }
  if (state === 'quoted') throw new Error(`CSV record ${records.length + 1} has an unclosed quoted field.`);
  finishRow();
  return records;
}

const aliases = {
  unit_id: ['unit_id', 'unit', 'unit_number', 'unit_no'],
  occupancy: ['occupancy', 'status', 'occupancy_status'],
  monthly_rent: ['monthly_rent', 'rent', 'lease_rent', 'contract_rent'],
  market_rent: ['market_rent', 'estimated_rent', 'market_monthly_rent'],
  source_date: ['source_date', 'as_of_date', 'source_as_of'],
};

function headerKey(value) {
  const normalized = value.trim().toLowerCase().replaceAll(/[\s-]+/g, '_');
  return Object.keys(aliases).find((key) => aliases[key].includes(normalized)) ?? null;
}

function rentCents(raw) {
  const value = raw.trim();
  if (value === '') return null;
  if (!/^\$?\s*(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(value)) return NaN;
  const amount = Math.round(Number(value.replace(/[$,\s]/g, '')) * 100);
  return Number.isFinite(amount) && amount <= maxMonthlyRentCents ? amount : NaN;
}

function failedRentRoll(errors) {
  return { valid: false, errors, rows: [], warnings: [], summary: null };
}

export function verifyRentRoll(text, cutoff = deviceSourceDate()) {
  if (typeof text !== 'string' || text.length > maxRentRollBytes || new TextEncoder().encode(text).byteLength > maxRentRollBytes) {
    return failedRentRoll(['Choose a CSV file no larger than 512 KB.']);
  }
  if (!strictDate(cutoff)) return failedRentRoll(['The device source-date limit is invalid.']);
  let records;
  try {
    records = readCsv(text);
  } catch (error) {
    return failedRentRoll([error.message]);
  }
  if (records.length < 2) return failedRentRoll(['The CSV needs headers and at least one unit record.']);
  if (records.length > maxUnits + 1) return failedRentRoll(['This property model supports at most 100 units in one rent roll.']);
  const [headers, ...data] = records;
  const keys = headers.map(headerKey);
  const required = ['unit_id', 'occupancy', 'monthly_rent'];
  const missing = required.filter((key) => !keys.includes(key));
  if (missing.length) return failedRentRoll([`Missing required columns. Add ${missing.join(', ')}.`]);
  const known = keys.filter(Boolean);
  if (new Set(known).size !== known.length) return failedRentRoll(['Two columns map to the same recognized field. Keep one column per field.']);

  const index = Object.fromEntries(keys.flatMap((key, column) => key ? [[key, column]] : []));
  const seen = new Set();
  const errors = [];
  const rows = [];
  let marketInRent = 0;

  for (const [rowIndex, fields] of data.entries()) {
    const record = rowIndex + 2;
    if (fields.length !== headers.length) {
      errors.push(`Record ${record} has ${fields.length} columns. Expected ${headers.length}. Quote values containing commas.`);
      continue;
    }
    const unitId = fields[index.unit_id].trim();
    const occupancy = fields[index.occupancy].trim().toLowerCase();
    const monthlyRent = rentCents(fields[index.monthly_rent]);
    const marketRent = rentCents(fields[index.market_rent] ?? '');
    const sourceDate = (fields[index.source_date] ?? '').trim();
    const start = errors.length;
    const unitKey = nameKey(unitId);
    if (!unitId || unitId.length > 80 || /[\x00-\x1f\x7f]/.test(unitId)) errors.push(`Record ${record}: enter a unit ID of 1 to 80 characters.`);
    if (unitId && seen.has(unitKey)) errors.push(`Record ${record}: duplicate unit ID. Use one row per legal unit.`);
    if (!['occupied', 'vacant'].includes(occupancy)) errors.push(`Record ${record}: occupancy must be occupied or vacant.`);
    if (Number.isNaN(monthlyRent) || (occupancy === 'occupied' && monthlyRent === null)) errors.push(`Record ${record}: enter a nonnegative monthly_rent in dollars for occupied units.`);
    if (Number.isNaN(marketRent)) errors.push(`Record ${record}: enter a nonnegative market_rent, or leave it blank.`);
    if (sourceDate && (!strictDate(sourceDate) || sourceDate > cutoff)) errors.push(`Record ${record}: source_date must be a valid YYYY-MM-DD through ${cutoff}.`);
    if (errors.length !== start) continue;
    seen.add(unitKey);
    const estimatedRent = occupancy === 'vacant' ? marketRent ?? (monthlyRent > 0 ? monthlyRent : null) : marketRent;
    if (occupancy === 'vacant' && marketRent === null && monthlyRent > 0) marketInRent += 1;
    rows.push({ unitId, occupancy, monthlyRent: occupancy === 'occupied' ? monthlyRent : null, estimatedRent, sourceDate: sourceDate || null });
  }

  if (errors.length) {
    const shown = errors.slice(0, 20);
    if (errors.length > shown.length) shown.push(`${errors.length - shown.length} additional validation errors.`);
    return failedRentRoll(shown);
  }

  const occupiedRows = rows.filter(({ occupancy }) => occupancy === 'occupied');
  const vacantRows = rows.filter(({ occupancy }) => occupancy === 'vacant');
  const occupiedCents = occupiedRows.reduce((sum, row) => sum + row.monthlyRent, 0);
  const vacantEstimateCents = vacantRows.reduce((sum, row) => sum + (row.estimatedRent ?? 0), 0);
  const potentialCents = occupiedCents + vacantEstimateCents;
  if (potentialCents > maxMonthlyRentCents) return failedRentRoll(['Combined monthly rent exceeds this property model’s $10 million capacity.']);
  const missingVacantEstimates = vacantRows.filter(({ estimatedRent }) => estimatedRent === null).length;
  const datedRows = rows.filter(({ sourceDate }) => sourceDate).length;
  const sourceDates = [...new Set(rows.flatMap(({ sourceDate }) => sourceDate ? [sourceDate] : []))].sort();
  const warnings = [];
  if (known.length < headers.length) warnings.push(`${headers.length - known.length} unrecognized columns were excluded. Tenant names, contact details and payments are not used.`);
  if (marketInRent) warnings.push(`${marketInRent} vacant-unit amounts in monthly_rent were treated as estimates, outside in-place rent.`);
  if (missingVacantEstimates) warnings.push(`${missingVacantEstimates} vacant units lack rent estimates. Full-occupancy transfer requires a complete estimate for every vacant unit.`);
  if (datedRows !== rows.length) warnings.push(`${rows.length - datedRows} unit records have no source date.`);
  if (sourceDates.length > 1) warnings.push('Source dates vary by unit. Reconcile lease and occupancy changes before relying on the totals.');
  return {
    valid: true, errors: [], warnings, rows,
    summary: {
      units: rows.length, occupied: occupiedRows.length, vacant: vacantRows.length, physicalVacancyPct: 100 * vacantRows.length / rows.length,
      occupiedRent: occupiedCents / 100, vacantEstimate: vacantEstimateCents / 100, potentialRent: potentialCents / 100,
      economicVacancyPct: potentialCents > 0 ? 100 * vacantEstimateCents / potentialCents : 0,
      missingVacantEstimates, datedRows, sourceDates, sourceDateLimit: cutoff,
    },
  };
}

export function rentRollTransfer(review, basis, currentVacancy, importedAt, appliedAt) {
  if (!review?.valid) return null;
  const summary = review.summary;
  if (!['in-place', 'full-occupancy'].includes(basis) || (basis === 'full-occupancy' && summary.missingVacantEstimates > 0)) return null;
  const inPlace = basis === 'in-place';
  const figures = {
    units: summary.units,
    grossRent: inPlace ? summary.occupiedRent : summary.potentialRent,
    vacancyPct: inPlace ? 0 : currentVacancy,
  };
  const provenance = acceptedProvenance({
    ...figures,
    basis,
    importedAt,
    appliedAt,
    sourceDates: summary.sourceDates,
    sourceDateLimit: summary.sourceDateLimit,
    datedRows: summary.datedRows,
  });
  return provenance ? { figures, provenance } : null;
}

function csvCell(value) {
  const text = String(value ?? '');
  const prefix = typeof value !== 'number' && /^(?:[\t\r\n]|[\s\uFEFF]*[=+\-@＝＋－＠])/.test(text) ? "'" : '';
  return `"${prefix}${text.replaceAll('"', '""')}"`;
}

const encodeCsv = (rows) => rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';

const rentHeaders = ['unit_id', 'occupancy', 'monthly_rent', 'market_rent', 'source_date'];
export const sampleRentRollCsv = encodeCsv([
  rentHeaders,
  ['A1', 'occupied', 1800, 1900, '2026-03-02'],
  ['A2', 'occupied', 1725, 1825, '2026-03-02'],
  ['A3', 'vacant', '', 1950, '2026-03-02'],
  ['B1', 'occupied', 1880, 1950, '2026-03-02'],
  ['B2', 'occupied', 1750, 1825, '2026-03-02'],
  ['B3', 'occupied', 1825, 1900, '2026-03-02'],
]);

export function exportRentRollCsv(review) {
  if (!review?.valid) return null;
  return encodeCsv([rentHeaders, ...review.rows.map(({ unitId, occupancy, monthlyRent, estimatedRent, sourceDate }) =>
    [unitId, occupancy, monthlyRent === null ? '' : monthlyRent / 100, estimatedRent === null ? '' : estimatedRent / 100, sourceDate])]);
}

export function comparePropertyScenarios(scenarios) {
  return scenarios.map((item) => {
    const cases = stressRental(item.input);
    return { item, base: cases[0].case, downside: cases.at(-1).case };
  });
}

const moneyColumns = [
  ['preRefiCash', 'Cash needed before refinance'],
  ['peakCash', 'Peak owner cash'],
  ['cashGap', 'Funding gap'],
  ['refinanceLoan', 'Refinance loan'],
  ['netProceeds', 'Net refinance proceeds'],
  ['cashLeft', 'Cash left invested'],
  ['annualNoi', 'Annual net operating income'],
  ['residual', 'Monthly pretax residual'],
];

export function exportScenarioComparisonCsv(rows) {
  const headers = [
    'Scenario', 'Property model', 'Saved UTC', 'Updated UTC', 'Rent roll imported UTC', 'Rent roll applied UTC', 'Rent roll source dates',
    'Rent roll basis', ...moneyColumns.map(([, title]) => `${title} (USD)`), 'Refinance bound', 'Coverage ratio',
    'Combined downside peak cash (USD)', 'Combined downside monthly residual (USD)', 'Combined downside net refinance proceeds (USD)',
    'Units', 'Scheduled monthly rent (USD)', 'Vacancy (%)', 'Purchase (USD)', 'Rehab (USD)', 'Appraisal (USD)', 'Refinance LTV limit (%)',
    'Required coverage ratio', 'Coverage method', 'Refinance annual interest (%)', 'Acquisition loan maturity (months)', 'Months to refinance',
  ];
  const values = rows.map(({ item, base, downside }) => [
    item.name, propertyPresets[item.preset].title, item.createdAt, item.updatedAt, item.rentRoll?.importedAt, item.rentRoll?.appliedAt,
    item.rentRoll?.sourceDates.join(' | '), item.rentRoll?.basis, ...moneyColumns.map(([key]) => Number(base[key].toFixed(2))),
    base.binding, base.refiCoverage === null ? '' : Number(base.refiCoverage.toFixed(4)), Number(downside.peakCash.toFixed(2)),
    Number(downside.residual.toFixed(2)), Number(downside.netProceeds.toFixed(2)),
    base.input.units, base.input.grossRent, Number(base.input.vacancyPct.toFixed(6)), base.input.purchase, base.input.rehab, base.input.appraisalValue,
    base.input.maxLtv, base.input.minimumCoverage, base.input.coverageBasis, base.input.refinanceRate, base.input.bridgeTerm, base.input.monthsHeld,
  ]);
  return encodeCsv([headers, ...values]);
}
