export type UnitDimension = 'LENGTH' | 'MASS' | 'VOLUME' | 'AREA' | 'PRESSURE' | 'FORCE' | 'PERCENT' | 'DENSITY' | 'MASS_PER_LENGTH' | 'TIME' | 'TEMPERATURE' | 'CONCENTRATION';

export interface UnitDefinition {
  code: string;
  symbol: string;
  dimension: UnitDimension;
  factorToBase: number;
}

export const UNIT_REGISTRY: Record<string, UnitDefinition> = {
  m: { code: 'M', symbol: 'm', dimension: 'LENGTH', factorToBase: 1 },
  mm: { code: 'MM', symbol: 'mm', dimension: 'LENGTH', factorToBase: 0.001 },
  cm: { code: 'CM', symbol: 'cm', dimension: 'LENGTH', factorToBase: 0.01 },
  kg: { code: 'KG', symbol: 'kg', dimension: 'MASS', factorToBase: 1 },
  g: { code: 'G', symbol: 'g', dimension: 'MASS', factorToBase: 0.001 },
  m3: { code: 'M3', symbol: 'm³', dimension: 'VOLUME', factorToBase: 1 },
  'cm3': { code: 'CM3', symbol: 'cm³', dimension: 'VOLUME', factorToBase: 0.000001 },
  'm²': { code: 'M2', symbol: 'm²', dimension: 'AREA', factorToBase: 1 },
  m2: { code: 'M2', symbol: 'm²', dimension: 'AREA', factorToBase: 1 },
  'cm²': { code: 'CM2', symbol: 'cm²', dimension: 'AREA', factorToBase: 0.0001 },
  cm2: { code: 'CM2', symbol: 'cm²', dimension: 'AREA', factorToBase: 0.0001 },
  Pa: { code: 'PA', symbol: 'Pa', dimension: 'PRESSURE', factorToBase: 1 },
  kPa: { code: 'KPA', symbol: 'kPa', dimension: 'PRESSURE', factorToBase: 1000 },
  MPa: { code: 'MPA', symbol: 'MPa', dimension: 'PRESSURE', factorToBase: 1000000 },
  N: { code: 'N', symbol: 'N', dimension: 'FORCE', factorToBase: 1 },
  kN: { code: 'KN', symbol: 'kN', dimension: 'FORCE', factorToBase: 1000 },
  '%': { code: 'PERCENT', symbol: '%', dimension: 'PERCENT', factorToBase: 1 },
  'kg/m³': { code: 'KG_PER_M3', symbol: 'kg/m³', dimension: 'DENSITY', factorToBase: 1 },
  'g/cm³': { code: 'G_PER_CM3', symbol: 'g/cm³', dimension: 'DENSITY', factorToBase: 1000 },
  'kg/m3': { code: 'KG_PER_M3', symbol: 'kg/m3', dimension: 'DENSITY', factorToBase: 1 },
  'g/cm3': { code: 'G_PER_CM3', symbol: 'g/cm3', dimension: 'DENSITY', factorToBase: 1000 },
  'kg/m': { code: 'KG_PER_M', symbol: 'kg/m', dimension: 'MASS_PER_LENGTH', factorToBase: 1 },
  s: { code: 'S', symbol: 's', dimension: 'TIME', factorToBase: 1 },
  min: { code: 'MIN', symbol: 'min', dimension: 'TIME', factorToBase: 60 },
  day: { code: 'DAY', symbol: 'day', dimension: 'TIME', factorToBase: 86400 },
  us: { code: 'US', symbol: 'us', dimension: 'TIME', factorToBase: 0.000001 },
  C: { code: 'C', symbol: '°C', dimension: 'TEMPERATURE', factorToBase: 1 },
  L: { code: 'L', symbol: 'L', dimension: 'VOLUME', factorToBase: 0.001 },
  'mg/L': { code: 'MG_PER_L', symbol: 'mg/L', dimension: 'CONCENTRATION', factorToBase: 1 },
};

function getUnit(unit: string): UnitDefinition {
  const definition = UNIT_REGISTRY[unit.trim()];
  if (!definition) throw new Error(`Unsupported unit: ${unit}`);
  return definition;
}

export function convertUnit(value: number, fromUnit: string, toUnit: string): number {
  const from = getUnit(fromUnit);
  const to = getUnit(toUnit);
  if (from.dimension !== to.dimension) {
    throw new Error(`Cannot convert ${fromUnit} to ${toUnit}: dimensions differ`);
  }
  return (value * from.factorToBase) / to.factorToBase;
}

export function normalizeMeasurement(value: number, unit: string): { value: number; unit: string; dimension: UnitDimension } {
  const definition = getUnit(unit);
  return { value: value * definition.factorToBase, unit: definition.symbol, dimension: definition.dimension };
}

export function isSupportedUnit(unit: string): boolean {
  return Boolean(UNIT_REGISTRY[unit.trim()]);
}
