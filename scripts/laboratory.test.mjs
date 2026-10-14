import assert from 'node:assert/strict';
import test from 'node:test';
import { convertUnit } from '../lib/lab/units.ts';
import { compressiveStrength, moistureContent, relativeCompaction, waterAbsorption } from '../lib/lab/calculations.ts';
import { evaluateAcceptance } from '../lib/lab/acceptance.ts';

test('unit conversion rejects different dimensions and converts compatible units', () => {
  assert.equal(convertUnit(1000, 'g', 'kg'), 1);
  assert.equal(convertUnit(1, 'kN', 'N'), 1000);
  assert.throws(() => convertUnit(1, 'kg', 'm'));
});

test('controlled laboratory formulae return auditable values', () => {
  assert.equal(moistureContent(110, 100).value, 10);
  assert.equal(waterAbsorption(100, 103).value, 3);
  assert.equal(compressiveStrength(100000, 0.01).value, 10000000);
  assert.equal(relativeCompaction(1800, 2000).value, 90);
});

test('unverified acceptance criteria require review', () => {
  assert.equal(evaluateAcceptance(90).status, 'REVIEW_REQUIRED');
  assert.equal(evaluateAcceptance(90, { verified: true, operator: 'MIN', minimum: 85 }).status, 'PASS');
  assert.equal(evaluateAcceptance(80, { verified: true, operator: 'MIN', minimum: 85 }).status, 'FAIL');
});
