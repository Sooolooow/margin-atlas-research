export const EDITION_CUTOFF = '2026-03-10';
export const FIRST_TREASURY_DATE = '1990-01-01';
const FIRST_TREASURY_YEAR = Number(FIRST_TREASURY_DATE.slice(0, 4));
const TREASURY_RATES_URL = 'https://home.treasury.gov/resource-center/data-chart-center/interest-rates';
const TREASURY_SERIES = 'daily_treasury_yield_curve';
const YIELD_COLUMNS = {
  threeMonth: '3 Mo',
  sixMonth: '6 Mo',
  oneYear: '1 Yr',
  tenYear: '10 Yr',
};

export function isCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function hostDate(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function treasuryCutoff() {
  const today = hostDate();
  const configured = process.env.ATLAS_AS_OF;
  if (isCalendarDate(configured) && configured >= FIRST_TREASURY_DATE && configured <= today) {
    return configured;
  }
  return today < EDITION_CUTOFF ? today : EDITION_CUTOFF;
}

function parseTreasuryRates(csv, year, requestedDate) {
  // Treasury uses numeric values and slash-delimited dates with quoted column names.
  const [header, ...rows] = csv.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  const headers = header.split(',').map((field) => field.trim().replace(/^"|"$/g, ''));
  const dateIndex = headers.indexOf('Date');
  const rateColumns = Object.entries(YIELD_COLUMNS).map(([key, name]) => [key, headers.indexOf(name)]);
  if (dateIndex < 0 || rateColumns.some(([, index]) => index < 0)) {
    throw new Error('The Treasury feed is missing a required column.');
  }

  let latest = null;
  for (const row of rows) {
    const fields = row.split(',');
    const [month, day, observationYear] = (fields[dateIndex] ?? '').trim().split('/');
    if (observationYear !== String(year)) continue;
    const date = `${observationYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    if (!isCalendarDate(date) || date > requestedDate || (latest && date <= latest.date)) continue;

    const rates = rateColumns.map(([key, index]) => {
      const value = (fields[index] ?? '').trim();
      return [key, /^-?\d+(?:\.\d+)?$/.test(value) ? Number(value) : NaN];
    });
    if (rates.every(([, rate]) => Number.isFinite(rate))) latest = { date, ...Object.fromEntries(rates) };
  }
  return latest;
}

async function fetchTreasuryYear(year, requestedDate, signal) {
  const url = `${TREASURY_RATES_URL}/daily-treasury-rates.csv/${year}/all?type=${TREASURY_SERIES}&page&_format=csv`;
  const response = await fetch(url, { redirect: 'error', signal });
  if (!response.ok || !response.headers.get('content-type')?.includes('text/csv')) {
    await response.body?.cancel();
    throw new Error('Treasury returned an unexpected response.');
  }
  return parseTreasuryRates(await response.text(), year, requestedDate);
}

export async function getTreasuryObservation(requestedDate, signal) {
  const year = Number(requestedDate.slice(0, 4));
  let observation = await fetchTreasuryYear(year, requestedDate, signal);
  if (!observation && year > FIRST_TREASURY_YEAR) {
    observation = await fetchTreasuryYear(year - 1, requestedDate, signal);
  }
  if (!observation) return null;

  const [observationYear, observationMonth] = observation.date.split('-');
  const source = `${TREASURY_RATES_URL}/TextView?type=${TREASURY_SERIES}&field_tdr_date_value_month=${observationYear}${observationMonth}`;
  return { ...observation, requestedDate, source, retrievedAt: new Date().toISOString() };
}
