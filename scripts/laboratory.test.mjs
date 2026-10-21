import assert from 'node:assert/strict';
import test from 'node:test';
import { convertUnit } from '../lib/lab/units.ts';
import { compressiveStrength, gradingPercentages, moistureContent, relativeCompaction, waterAbsorption } from '../lib/lab/calculations.ts';
import { evaluateAcceptance } from '../lib/lab/acceptance.ts';

test('unit conversion rejects different dimensions and converts compatible units', () => {
  assert.equal(convertUnit(1000, 'g', 'kg'), 1);
  assert.equal(convertUnit(1, 'kN', 'N'), 1000);
  assert.equal(convertUnit(12.5, 'kg/m', 'kg/m'), 12.5);
  assert.throws(() => convertUnit(1, 'kg', 'm'));
});

test('controlled laboratory formulae return auditable values', () => {
  assert.equal(moistureContent(110, 100).value, 10);
  assert.equal(waterAbsorption(100, 103).value, 3);
  assert.equal(compressiveStrength(100000, 0.01).value, 10000000);
  assert.equal(relativeCompaction(1800, 2000).value, 90);
});

test('aggregate grading calculates retained and passing percentages in sieve order', () => {
  const result = gradingPercentages([10, 20, 30], 100);
  assert.deepEqual(result.retained, [10, 20, 30]);
  assert.deepEqual(result.cumulativeRetained, [10, 30, 60]);
  assert.deepEqual(result.passing, [90, 70, 40]);
});

test('unverified acceptance criteria require review', () => {
  assert.equal(evaluateAcceptance(90).status, 'REVIEW_REQUIRED');
  assert.equal(evaluateAcceptance(90, { verified: true, operator: 'MIN', minimum: 85 }).status, 'PASS');
  assert.equal(evaluateAcceptance(80, { verified: true, operator: 'MIN', minimum: 85 }).status, 'FAIL');
  assert.equal(evaluateAcceptance(5, { verified: true, operator: 'RANGE', minimum: 1, maximum: 10 }).status, 'PASS');
});

test('custom qualitative criteria support explicit text evaluation', () => {
  assert.equal(evaluateAcceptance('Acceptable', { verified: true, operator: 'TEXT_EQUALS', expectedText: 'Acceptable' }).status, 'PASS');
  assert.equal(evaluateAcceptance('Rejected', { verified: true, operator: 'TEXT_EQUALS', expectedText: 'Acceptable' }).status, 'FAIL');
  assert.equal(evaluateAcceptance('Acceptable', { verified: false, operator: 'TEXT_EQUALS', expectedText: 'Acceptable' }).status, 'REVIEW_REQUIRED');
});
