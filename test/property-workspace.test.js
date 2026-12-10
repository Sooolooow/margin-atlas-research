import assert from 'node:assert/strict';
import test from 'node:test';
import { propertyPresets, underwriteRental } from '../src/real-estate.js';
import {
  comparePropertyScenarios, deviceSourceDate, exportRentRollCsv, exportScenarioComparisonCsv, propertyStorageKey,
  readPropertyLibrary, rentRollSupportsInput, rentRollTransfer, sampleRentRollCsv, savePropertyScenario, verifyRentRoll as verifyThrough, writePropertyLibrary,
} from '../src/property-workspace.js';

const importedAt = '2026-03-10T16:00:00.000Z';
const appliedAt = '2026-03-10T16:02:14.000Z';
const updatedAt = '2026-03-10T16:06:28.000Z';
const synth = { name: 'Six-unit · base', preset: 'sixUnit', input: propertyPresets.sixUnit.input, id: 'sample-six-unit', now: appliedAt };
const verifyRentRoll = (csv) => verifyThrough(csv, '2026-03-10');

function localMemory() {
  const store = new Map();
  return { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
}

test('property cases use stable IDs and distinct names and preserve creation time on updates', () => {
  const stored = savePropertyScenario([], synth);
  assert.equal(stored.item.name, synth.name);
  assert.equal(stored.item.id, synth.id);
  assert.throws(() => savePropertyScenario(stored.scenarios, { ...synth, name: '  SIX-UNIT · BASE  ', id: 'second' }), /already uses that name/);
  const updated = savePropertyScenario(stored.scenarios, {
    ...synth, name: 'Six-unit · lower rent', input: { ...synth.input, grossRent: 10500 }, now: updatedAt, replaceId: synth.id,
  });
  assert.equal(updated.scenarios.length, 1);
  assert.equal(updated.item.id, synth.id);
  assert.equal(updated.item.createdAt, appliedAt);
  assert.equal(updated.item.updatedAt, updatedAt);
  assert.equal(updated.item.input.grossRent, 10500);
});

test('named inputs round-trip in local storage and corrupt data remain intact', () => {
  const local = localMemory();
  const saved = savePropertyScenario([], synth);
  assert.deepEqual(readPropertyLibrary(local), { scenarios: [], status: 'ready' });
  assert.equal(writePropertyLibrary(local, saved.scenarios), true);
  assert.deepEqual(readPropertyLibrary(local), { scenarios: saved.scenarios, status: 'ready' });
  local.setItem(propertyStorageKey, '{"version":98,"scenarios":[]}');
  assert.deepEqual(readPropertyLibrary(local), { scenarios: [], status: 'invalid' });
  assert.equal(local.getItem(propertyStorageKey), '{"version":98,"scenarios":[]}');
});

test('storage failures are observable and duplicate or out-of-schema records are rejected', () => {
  const local = localMemory();
  const { item } = savePropertyScenario([], synth);
  assert.equal(writePropertyLibrary(undefined, [item]), false);
  assert.equal(readPropertyLibrary({ getItem() { throw new Error('Denied'); } }).status, 'unavailable');
  writePropertyLibrary(local, [item, item]);
  assert.equal(readPropertyLibrary(local).status, 'invalid');
  writePropertyLibrary(local, [{ ...item, input: { ...item.input, units: 200 } }]);
  assert.equal(readPropertyLibrary(local).status, 'invalid');
});

test('CSV aliases, BOM, CRLF, escaped quotes and currency cents reconcile without storing unrelated fields', () => {
  const review = verifyRentRoll('\uFEFFUnit Number,Status,Lease Rent,Market Rent,As Of Date,Private name\r\n"A ""West""",occupied,"$1,235.59",1300,2026-03-02,example person\r\n"B, upper",vacant,,1825.02,2026-03-09,\r\n');
  assert.equal(review.valid, true);
  assert.equal(review.rows[0].unitId, 'A "West"');
  assert.equal(review.rows[1].unitId, 'B, upper');
  assert.equal(review.summary.occupiedRent, 1235.59);
  assert.equal(review.summary.potentialRent, 3060.61);
  assert.equal(review.summary.physicalVacancyPct, 50);
  assert.deepEqual(review.summary.sourceDates, ['2026-03-02', '2026-03-09']);
  assert.match(review.warnings[0], /1 unrecognized columns/);
  assert.doesNotMatch(JSON.stringify(review), /example person|Private name/);
});

test('malformed shapes, duplicate units and unusable records stop the whole import', () => {
  const malformed = verifyRentRoll('unit_id,occupancy,monthly_rent\nA,occupied,"1950\n');
  assert.equal(malformed.valid, false);
  assert.match(malformed.errors[0], /unclosed quoted field/);
  assert.equal(verifyRentRoll('unit_id,occupancy,monthly_rent,rent\nA,occupied,1950,1950').valid, false);
  const rejected = verifyRentRoll('unit_id,occupancy,monthly_rent,source_date\nA,occupied,1950,2026-03-02\na,occupied,1500,2026-03-02\nC,unknown,-300,2026-02-30\nD,occupied\n');
  assert.deepEqual(rejected.rows, []);
  assert.equal(rejected.valid, false);
  assert(rejected.errors.some((error) => error.includes('duplicate unit ID')));
  assert(rejected.errors.some((error) => error.includes('occupancy must be')));
  assert(rejected.errors.some((error) => error.includes('nonnegative monthly_rent')));
  assert(rejected.errors.some((error) => error.includes('valid YYYY-MM-DD')));
  assert(rejected.errors.some((error) => error.includes('Expected 4')));
});

test('an explicit test cutoff accepts that source date and holds later source dates', () => {
  assert.equal(verifyRentRoll('unit_id,occupancy,monthly_rent,source_date\nA,occupied,1600,2026-03-10').valid, true);
  const late = verifyRentRoll('unit_id,occupancy,monthly_rent,source_date\nA,occupied,1600,2026-03-11');
  assert.equal(late.valid, false);
  assert.match(late.errors[0], /2026-03-10/);
  const blank = verifyRentRoll('unit_id,occupancy,monthly_rent\nA,occupied,1600');
  assert.equal(blank.summary.datedRows, 0);
  assert.match(blank.warnings[0], /no source date/);
});

test('later user rent rolls can use the device day independent of the public research cutoff', () => {
  const fixture = new Date(2026, 11, 10, 9);
  assert.equal(deviceSourceDate(fixture), '2026-12-10');
  const newer = verifyThrough('unit_id,occupancy,monthly_rent,source_date\nA,occupied,1600,2026-12-10', deviceSourceDate(fixture));
  const moved = rentRollTransfer(newer, 'in-place', 7, '2026-12-10T16:13:00.000Z', '2026-12-10T16:17:00.000Z');
  assert.equal(newer.valid, true);
  assert.deepEqual(moved.provenance.sourceDates, ['2026-12-10']);
  assert.equal(moved.provenance.sourceDateLimit, '2026-12-10');
  assert.equal(verifyThrough('unit_id,occupancy,monthly_rent,source_date\nA,occupied,1600,2026-12-11', deviceSourceDate(fixture)).valid, false);
});

test('file and aggregate rent bounds match the property model rather than silently clipping', () => {
  assert.equal(verifyRentRoll('x'.repeat(512 * 1024 + 1)).valid, false);
  const tooManyUnits = ['unit_id,occupancy,monthly_rent', ...Array.from({ length: 101 }, (_, index) => `${index},occupied,1000`)].join('\n');
  assert.match(verifyRentRoll(tooManyUnits).errors[0], /100 units/);
  assert.match(verifyRentRoll('unit_id,occupancy,monthly_rent\nA,occupied,9000000\nB,occupied,2000000').errors[0], /capacity/);
});

test('in-place transfer excludes vacant rent from the property and rent/PITIA coverage basis', () => {
  const roll = verifyRentRoll(sampleRentRollCsv);
  assert.equal(roll.summary.potentialRent, 10930);
  assert.equal(roll.summary.vacant, 1);
  assert.equal(roll.summary.physicalVacancyPct, 100 / 6);
  const moved = rentRollTransfer(roll, 'in-place', 7.5, importedAt, appliedAt);
  assert.deepEqual(moved.figures, { units: 6, grossRent: 8980, vacancyPct: 0 });
  assert.equal(moved.provenance.importedAt, importedAt);
  assert.equal(moved.provenance.appliedAt, appliedAt);
  assert.deepEqual(moved.provenance.sourceDates, ['2026-03-02']);
  const result = underwriteRental({ ...synth.input, ...moved.figures });
  assert.equal(result.collectedRent, 8980);
  assert.equal(result.input.purchase, synth.input.purchase);
  assert.equal(result.input.refinanceRate, synth.input.refinanceRate);
});

test('full-occupancy transfer preserves existing vacancy and requires a complete set of estimates', () => {
  const roll = verifyRentRoll(sampleRentRollCsv);
  const moved = rentRollTransfer(roll, 'full-occupancy', 7.5, importedAt, appliedAt);
  assert.deepEqual(moved.figures, { units: 6, grossRent: 10930, vacancyPct: 7.5 });
  const missing = verifyRentRoll('unit_id,occupancy,monthly_rent\nA,occupied,1600\nB,vacant,');
  assert.equal(rentRollTransfer(missing, 'full-occupancy', 7, importedAt, appliedAt), null);
  assert.deepEqual(rentRollTransfer(missing, 'in-place', 7, importedAt, appliedAt).figures, { units: 2, grossRent: 1600, vacancyPct: 0 });
});

test('saved source provenance is retained only while the transferred property inputs agree', () => {
  const roll = verifyRentRoll(sampleRentRollCsv);
  const moved = rentRollTransfer(roll, 'in-place', 7.5, importedAt, appliedAt);
  const input = { ...synth.input, ...moved.figures };
  const linked = savePropertyScenario([], { ...synth, input, rentRoll: moved.provenance });
  assert.equal(rentRollSupportsInput(moved.provenance, linked.item.input), true);
  assert.deepEqual(linked.item.rentRoll, moved.provenance);
  const edited = savePropertyScenario(linked.scenarios, {
    ...synth, input: { ...input, vacancyPct: 2 }, rentRoll: moved.provenance, replaceId: synth.id, now: updatedAt,
  });
  assert.equal(edited.item.rentRoll, null);
});

test('reviewed rent export carries source values and protects spreadsheet formula-shaped identifiers', () => {
  const roll = verifyRentRoll('unit_id,occupancy,monthly_rent,market_rent,source_date\n=1+1,occupied,1250.22,1400,2026-03-09\nB,vacant,1950,,2026-03-10');
  const csv = exportRentRollCsv(roll);
  assert.match(csv, /"'=1\+1"/);
  const readback = verifyRentRoll(csv);
  assert.deepEqual(readback.summary.sourceDates, roll.summary.sourceDates);
  assert.equal(readback.summary.occupiedRent, 1250.22);
  assert.equal(readback.summary.vacantEstimate, 1950);
  assert.equal(exportRentRollCsv({ valid: false }), null);
});

test('comparison calculates each saved scenario and exports negative numbers and UTC source records', () => {
  const roll = verifyRentRoll(sampleRentRollCsv);
  const moved = rentRollTransfer(roll, 'in-place', 7.5, importedAt, appliedAt);
  const saved = savePropertyScenario([], { ...synth, name: '=forecast', input: { ...synth.input, ...moved.figures }, rentRoll: moved.provenance });
  const detached = savePropertyScenario(saved.scenarios, { ...synth, name: 'Detached', preset: 'detached', input: propertyPresets.detached.input, id: 'detached-trial' });
  const comparison = comparePropertyScenarios(detached.scenarios);
  assert.equal(comparison.length, 2);
  assert(comparison.every(({ base, downside }) => downside.peakCash >= base.peakCash));
  const csv = exportScenarioComparisonCsv(comparison);
  assert.match(csv, /"'=forecast"/);
  assert.match(csv, /"-330\.99"/);
  assert.match(csv, /"2026-03-10T16:00:00\.000Z","2026-03-10T16:02:14\.000Z","2026-03-02"/);
});
