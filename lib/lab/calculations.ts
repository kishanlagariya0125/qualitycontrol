export type CalculationKey =
  | 'MOISTURE_CONTENT'
  | 'GRADING_PERCENTAGES'
  | 'WATER_ABSORPTION'
  | 'BULK_DENSITY'
  | 'COMPRESSIVE_STRENGTH_LOAD_AREA'
  | 'DRY_DENSITY_FROM_MOISTURE'
  | 'RELATIVE_COMPACTION';

export interface CalculationResult {
  formulaKey: CalculationKey;
  formulaVersion: '1';
  value: number;
  unit: string;
  inputs: Record<string, number | number[]>;
  breakdown: string;
}

function requirePositive(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${label} must be greater than zero`);
}

export function moistureContent(wetMass: number, dryMass: number): CalculationResult {
  requirePositive(dryMass, 'Dry mass');
  if (wetMass < dryMass) throw new Error('Wet mass cannot be less than dry mass');
  const value = ((wetMass - dryMass) / dryMass) * 100;
  return { formulaKey: 'MOISTURE_CONTENT', formulaVersion: '1', value, unit: '%', inputs: { wetMass, dryMass }, breakdown: '(wet mass − dry mass) ÷ dry mass × 100' };
}

export function gradingPercentages(retainedMasses: number[], totalMass?: number): { retained: number[]; cumulativeRetained: number[]; passing: number[]; totalMass: number } {
  if (!retainedMasses.length || retainedMasses.some((value) => !Number.isFinite(value) || value < 0)) throw new Error('Retained masses must be non-negative values');
  const total = totalMass ?? retainedMasses.reduce((sum, value) => sum + value, 0);
  requirePositive(total, 'Total mass');
  const retained = retainedMasses.map((value) => (value / total) * 100);
  const cumulativeRetained: number[] = [];
  retained.forEach((value, index) => cumulativeRetained.push(value + (cumulativeRetained[index - 1] ?? 0)));
  const passing = cumulativeRetained.map((value) => 100 - value);
  return { retained, cumulativeRetained, passing, totalMass: total };
}

export function waterAbsorption(dryMass: number, saturatedMass: number): CalculationResult {
  requirePositive(dryMass, 'Dry mass');
  if (saturatedMass < dryMass) throw new Error('Saturated mass cannot be less than dry mass');
  const value = ((saturatedMass - dryMass) / dryMass) * 100;
  return { formulaKey: 'WATER_ABSORPTION', formulaVersion: '1', value, unit: '%', inputs: { dryMass, saturatedMass }, breakdown: '(saturated mass − dry mass) ÷ dry mass × 100' };
}

export function bulkDensity(mass: number, volume: number): CalculationResult {
  requirePositive(mass, 'Mass');
  requirePositive(volume, 'Volume');
  const value = mass / volume;
  return { formulaKey: 'BULK_DENSITY', formulaVersion: '1', value, unit: 'kg/m³', inputs: { mass, volume }, breakdown: 'mass ÷ volume' };
}

export function compressiveStrength(load: number, area: number): CalculationResult {
  requirePositive(load, 'Failure load');
  requirePositive(area, 'Loaded area');
  const value = load / area;
  return { formulaKey: 'COMPRESSIVE_STRENGTH_LOAD_AREA', formulaVersion: '1', value, unit: 'Pa', inputs: { load, area }, breakdown: 'failure load ÷ loaded area' };
}

export function dryDensityFromMoisture(bulkDensityValue: number, moisturePercent: number): CalculationResult {
  requirePositive(bulkDensityValue, 'Bulk density');
  if (!Number.isFinite(moisturePercent) || moisturePercent < 0) throw new Error('Moisture content must be non-negative');
  const value = bulkDensityValue / (1 + moisturePercent / 100);
  return { formulaKey: 'DRY_DENSITY_FROM_MOISTURE', formulaVersion: '1', value, unit: 'kg/m³', inputs: { bulkDensity: bulkDensityValue, moisturePercent }, breakdown: 'bulk density ÷ (1 + moisture content ÷ 100)' };
}

export function relativeCompaction(fieldDryDensity: number, maximumDryDensity: number): CalculationResult {
  requirePositive(fieldDryDensity, 'Field dry density');
  requirePositive(maximumDryDensity, 'Maximum dry density');
  const value = (fieldDryDensity / maximumDryDensity) * 100;
  return { formulaKey: 'RELATIVE_COMPACTION', formulaVersion: '1', value, unit: '%', inputs: { fieldDryDensity, maximumDryDensity }, breakdown: 'field dry density ÷ maximum dry density × 100' };
}

export function calculate(key: CalculationKey, inputs: Record<string, number | number[]>): CalculationResult | ReturnType<typeof gradingPercentages> {
  switch (key) {
    case 'MOISTURE_CONTENT': return moistureContent(Number(inputs.wetMass), Number(inputs.dryMass));
    case 'GRADING_PERCENTAGES': return gradingPercentages(inputs.retainedMasses as number[], inputs.totalMass as number | undefined);
    case 'WATER_ABSORPTION': return waterAbsorption(Number(inputs.dryMass), Number(inputs.saturatedMass));
    case 'BULK_DENSITY': return bulkDensity(Number(inputs.mass), Number(inputs.volume));
    case 'COMPRESSIVE_STRENGTH_LOAD_AREA': return compressiveStrength(Number(inputs.load), Number(inputs.area));
    case 'DRY_DENSITY_FROM_MOISTURE': return dryDensityFromMoisture(Number(inputs.bulkDensity), Number(inputs.moisturePercent));
    case 'RELATIVE_COMPACTION': return relativeCompaction(Number(inputs.fieldDryDensity), Number(inputs.maximumDryDensity));
  }
}
