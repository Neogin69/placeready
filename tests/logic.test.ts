import test from 'node:test';
import assert from 'node:assert/strict';
import { PlacementLogisticModel } from '../server/model';
import { matchCompanies } from '../src/lib/matching';
import { generateSuggestions } from '../src/lib/suggestions';
import { SAMPLE_COMPANIES } from '../src/lib/sampleCompanies';
import { parseCompaniesCsv, validatePredictionInput } from '../src/lib/validation';
import type { Company } from '../src/lib/types';

const model = new PlacementLogisticModel('/non-existent/placements.csv');
const sampleCompanyObjects: Company[] = SAMPLE_COMPANIES.map((s) => ({
  id: s.id,
  ...s.data,
}));

test('model trains on seeded synthetic data with isDemo = true and realistic metrics', () => {
  assert.equal(model.isDemo, true);
  assert.equal(model.metrics.sampleSize, 2000);
  assert.ok(model.metrics.accuracy >= 65 && model.metrics.accuracy <= 98);
  assert.ok(model.metrics.precision >= 55);
  assert.ok(model.metrics.recall >= 55);
});

test('strong student gets high clamped probability (<= 95) and eligible matches', () => {
  const input = {
    tenth: 92,
    twelfth: 94,
    cgpa: 9.1,
    backlogs: 0,
    programming: 4,
    communication: 4,
    aptitude: 4,
    internship: 3,
  };
  const pred = model.predict(input);
  assert.ok(pred.probability >= 75 && pred.probability <= 95, `Expected 75-95, got ${pred.probability}`);
  assert.equal(pred.band, 'strong');
  // No what-if ever suggests 10th or 12th
  assert.equal(pred.whatIfs.some((w) => (w.key as string) === 'tenth' || (w.key as string) === 'twelfth'), false);

  const match = matchCompanies(sampleCompanyObjects, input, 'CSE', 2026);
  assert.ok(match.eligible.length >= 5, `Expected >=5 eligible companies, got ${match.eligible.length}`);

  const suggestions = generateSuggestions(pred, match);
  assert.ok(suggestions.length >= 1 && suggestions.length <= 3);
});

test('weak student gets low clamped probability (>= 5) and encouraging 90-day off-campus plan', () => {
  const input = {
    tenth: 62,
    twelfth: 60,
    cgpa: 6.2,
    backlogs: 1,
    programming: 1,
    communication: 2,
    aptitude: 1,
    internship: 0,
  };
  const pred = model.predict(input);
  assert.ok(pred.probability >= 5 && pred.probability < 40, `Expected 5-39, got ${pred.probability}`);
  assert.equal(pred.band, 'building');
  assert.ok(pred.whatIfs.length > 0);
  assert.ok(pred.whatIfs.every((w) => w.gain > 0));
  assert.equal(pred.whatIfs.some((w) => (w.key as string) === 'tenth' || (w.key as string) === 'twelfth'), false);

  const match = matchCompanies(sampleCompanyObjects, input, 'CSE', 2026);
  assert.equal(match.eligible.length, 0);

  const suggestions = generateSuggestions(pred, match);
  assert.ok(suggestions.length >= 1 && suggestions.length <= 3);
  const combined = suggestions.map((s) => `${s.title} ${s.detail} ${s.steps.join(' ')}`).join(' ').toLowerCase();
  assert.ok(!combined.includes('no chance'));

  // Extreme tail profile still clamps safely at 5% and stays encouraging
  const extreme = model.predict({
    tenth: 55,
    twelfth: 52,
    cgpa: 5.2,
    backlogs: 4,
    programming: 1,
    communication: 1,
    aptitude: 1,
    internship: 0,
  });
  assert.equal(extreme.probability, 5);
  const extremeSuggestions = generateSuggestions(extreme, match);
  assert.ok(extremeSuggestions.length >= 1 && extremeSuggestions.length <= 3);
});

test('student blocked only by 10th marks gets no 10th/12th what-if and gets no-cutoff route suggestion', () => {
  const input = {
    tenth: 52,
    twelfth: 88,
    cgpa: 9.0,
    backlogs: 0,
    programming: 4,
    communication: 3,
    aptitude: 4,
    internship: 2,
  };
  const pred = model.predict(input);
  assert.ok(pred.probability >= 70 && pred.probability <= 95);
  assert.equal(pred.whatIfs.some((w) => (w.key as string) === 'tenth' || (w.key as string) === 'twelfth'), false);

  const match = matchCompanies(sampleCompanyObjects, input, 'CSE', 2026);
  assert.equal(match.blockedOnlyByStaticMarks, true);
  assert.ok(match.eligible.some((c) => c.company.minTenth === 0 && c.company.minTwelfth === 0));
  assert.ok(match.blocked.some((c) => c.missingCriteria.every((m) => m.key === 'tenth')));

  const suggestions = generateSuggestions(pred, match);
  assert.equal(suggestions[0].id, 'static-cutoff-pivot');
  assert.ok(suggestions[0].detail.toLowerCase().includes('cannot be changed'));
});

test('invalid prediction inputs return structured field errors', () => {
  const bad = validatePredictionInput({
    tenth: -5,
    twelfth: 120,
    cgpa: 11,
    backlogs: 2.5,
    programming: 5,
    communication: 0,
    aptitude: 'high',
    internship: -1,
  });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.tenth);
  assert.ok(bad.errors.twelfth);
  assert.ok(bad.errors.cgpa);
  assert.ok(bad.errors.backlogs);
  assert.ok(bad.errors.programming);
  assert.ok(bad.errors.communication);
  assert.ok(bad.errors.aptitude);
  assert.ok(bad.errors.internship);
});

test('company matcher skips companies that have not hired in the last 2 years', () => {
  const stale: Company = {
    ...sampleCompanyObjects[0],
    id: 'stale-co',
    name: 'Old Co',
    hiringHistory: [{ year: 2022, hired: 30 }],
  };
  const match = matchCompanies([stale], {
    tenth: 95,
    twelfth: 95,
    cgpa: 9.5,
    backlogs: 0,
    programming: 4,
    communication: 4,
    aptitude: 4,
    internship: 3,
  }, 'CSE', 2026);
  assert.equal(match.activeCompanyCount, 0);
  assert.equal(match.skippedInactiveCount, 1);
});

test('CSV parser reports row-level validation errors without crashing', () => {
  const csv = [
    'name,role,packageLpa,minTenth,minTwelfth,minCgpa,maxBacklogs,allowedBranches,minProgramming,minCommunication,minAptitude,internshipRequired,hiringHistory,source,lastVerifiedDate,isSample',
    'Valid Co,SDE,10,65,65,7,0,CSE;IT,2,2,2,false,2025:10;2026:12,Campus cell,2026-11-01,false',
    'Bad Co,Analyst,12,150,60,12,0,INVALID,5,2,2,false,bad,Unknown,2026/11/01,false',
  ].join('\n');

  const parsed = parseCompaniesCsv(csv);
  assert.equal(parsed.headerErrors.length, 0);
  assert.equal(parsed.rows.length, 2);
  assert.equal(parsed.rows[0].errors.length, 0);
  assert.ok(parsed.rows[0].company);
  assert.ok(parsed.rows[1].errors.length >= 4);
  assert.equal(parsed.rows[1].company, undefined);
});
