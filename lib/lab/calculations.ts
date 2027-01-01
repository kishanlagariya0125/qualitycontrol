export type CalculationKey =
  | 'MOISTURE_CONTENT'
  | 'GRADING_PERCENTAGES'
  | 'WATER_ABSORPTION'
  | 'BULK_DENSITY'
  | 'COMPRESSIVE_STRENGTH_LOAD_AREA'
  | 'DRY_DENSITY_FROM_MOISTURE'
  | 'RELATIVE_COMPACTION'
  | 'FLAKINESS_INDEX'
  | 'ELONGATION_INDEX'
  | 'FINES_PERCENT'
  | 'AGGREGATE_IMPACT_VALUE'
  | 'LOS_ANGELES_ABRASION'
  | 'AGGREGATE_CRUSHING_VALUE'
  | 'AGGREGATE_SPECIFIC_GRAVITY_ABSORPTION'
  | 'BULK_DENSITY_VOIDS'
  | 'CEMENT_FINENESS'
  | 'CEMENT_SETTING_TIME'
  | 'CEMENT_SOUNDNESS'
  | 'CONCRETE_SLUMP'
  | 'CBR'
  | 'PLASTICITY_INDEX'
  | 'DIFFERENTIAL_FREE_SWELL'
  | 'BITUMEN_PENETRATION'
  | 'BITUMEN_DUCTILITY'
  | 'BITUMEN_SOFTENING_POINT'
  | 'BITUMEN_SPECIFIC_GRAVITY'
  | 'BITUMEN_VISCOSITY'
  | 'BITUMEN_FLASH_FIRE'
  | 'MARSHALL_ANALYSIS'
  | 'WATER_TOTAL_HARDNESS'
  | 'WATER_SULPHATE'
  | 'WATER_ALKALINITY'
  | 'WATER_CHLORIDE'
  | 'COMPACTING_FACTOR'
  | 'CONCRETE_FLEXURAL_STRENGTH'
  | 'CONCRETE_SPLITTING_TENSILE'
  | 'UPV'
  | 'REBOUND_MEAN'
  | 'BITUMEN_SOLUBILITY'
  | 'FIELD_DRY_DENSITY'
  | 'SOIL_SPECIFIC_GRAVITY'
  | 'TEN_PERCENT_FINES'
  | 'SURFACE_MOISTURE'
  | 'CEMENT_CONSISTENCY'
  | 'CEMENT_BLAINE'
  | 'CEMENT_AUTOCLAVE'
  | 'PROCTOR_CURVE'
  | 'RELATIVE_DENSITY'
  | 'ORGANIC_MATTER'
  | 'SOIL_CLASSIFICATION'
  | 'STEEL_TENSILE'
  | 'WATER_SOLIDS'
  | 'WATER_ACIDITY';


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

function ratioFormula(formulaKey: CalculationKey, numerator: number, denominator: number, unit = '%', label = 'numerator ÷ denominator × 100'): CalculationResult {
  requirePositive(denominator, 'Denominator');
  if (!Number.isFinite(numerator) || numerator < 0) throw new Error('Numerator must be non-negative');
  const value = (numerator / denominator) * 100;
  return { formulaKey, formulaVersion: '1', value, unit, inputs: { numerator, denominator }, breakdown: label };
}

function differenceFormula(formulaKey: CalculationKey, first: number, second: number, unit: string, label: string): CalculationResult {
  if (!Number.isFinite(first) || !Number.isFinite(second)) throw new Error('Both readings are required');
  return { formulaKey, formulaVersion: '1', value: second - first, unit, inputs: { first, second }, breakdown: label };
}

function meanFormula(formulaKey: CalculationKey, values: number[], unit: string, label: string): CalculationResult {
  if (!values.length || values.some((value) => !Number.isFinite(value))) throw new Error('All readings are required');
  return { formulaKey, formulaVersion: '1', value: values.reduce((sum, value) => sum + value, 0) / values.length, unit, inputs: { values }, breakdown: label };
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
    case 'FLAKINESS_INDEX': return ratioFormula('FLAKINESS_INDEX', Number(inputs.flakyMass), Number(inputs.totalMass));
    case 'ELONGATION_INDEX': return ratioFormula('ELONGATION_INDEX', Number(inputs.elongatedMass), Number(inputs.totalMass));
    case 'FINES_PERCENT': return ratioFormula('FINES_PERCENT', Number(inputs.passingMass), Number(inputs.dryMass));
    case 'AGGREGATE_IMPACT_VALUE': return ratioFormula('AGGREGATE_IMPACT_VALUE', Number(inputs.finesMass), Number(inputs.ovenDryFractionMass));
    case 'LOS_ANGELES_ABRASION': return ratioFormula('LOS_ANGELES_ABRASION', Number(inputs.initialMass) - Number(inputs.retainedMass), Number(inputs.initialMass), '%', '(initial mass − retained mass) ÷ initial mass × 100');
    case 'AGGREGATE_CRUSHING_VALUE': return ratioFormula('AGGREGATE_CRUSHING_VALUE', Number(inputs.finesMass), Number(inputs.originalMass));
    case 'BULK_DENSITY_VOIDS': return bulkDensity(Number(inputs.containerFilledMass) - Number(inputs.containerMass), Number(inputs.containerVolume));
    case 'CEMENT_FINENESS': return ratioFormula('CEMENT_FINENESS', Number(inputs.residueMass), Number(inputs.initialMass));
    case 'CEMENT_SETTING_TIME': return differenceFormula('CEMENT_SETTING_TIME', Number(inputs.mixingTime), Number(inputs.finalSettingTime), 'min', 'final setting time − mixing time');
    case 'CEMENT_SOUNDNESS': return differenceFormula('CEMENT_SOUNDNESS', Number(inputs.initialReading), Number(inputs.finalReading), 'mm', 'final reading − initial reading');
    case 'CONCRETE_SLUMP': return differenceFormula('CONCRETE_SLUMP', Number(inputs.settledHeight), Number(inputs.coneHeight), 'mm', 'cone height − settled concrete height');
    case 'CBR': {
      const cbr25 = ratioFormula('CBR', Number(inputs.load25), Number(inputs.standardLoad25));
      const cbr5 = ratioFormula('CBR', Number(inputs.load5), Number(inputs.standardLoad5));
      return { ...cbr25, inputs: { load25: Number(inputs.load25), standardLoad25: Number(inputs.standardLoad25), load5: Number(inputs.load5), standardLoad5: Number(inputs.standardLoad5) }, breakdown: `CBR at 2.5 mm = ${cbr25.value.toFixed(3)}%; CBR at 5.0 mm = ${cbr5.value.toFixed(3)}%; report the handbook-selected design value.` };
    }
    case 'PLASTICITY_INDEX': return differenceFormula('PLASTICITY_INDEX', Number(inputs.plasticLimit), Number(inputs.liquidLimit), '%', 'liquid limit − plastic limit');
    case 'DIFFERENTIAL_FREE_SWELL': return ratioFormula('DIFFERENTIAL_FREE_SWELL', Number(inputs.swollenSoilVolume) - Number(inputs.drySoilVolume), Number(inputs.drySoilVolume), '%', '(swollen volume − dry volume) ÷ dry volume × 100');
    case 'BITUMEN_PENETRATION': return differenceFormula('BITUMEN_PENETRATION', Number(inputs.initialReading), Number(inputs.finalReading), '0.1 mm', 'final penetration − initial penetration');
    case 'BITUMEN_DUCTILITY': return meanFormula('BITUMEN_DUCTILITY', [Number(inputs.breakDistance1), Number(inputs.breakDistance2), Number(inputs.breakDistance3)], 'cm', '(sum of break distances) ÷ 3');
    case 'BITUMEN_SOFTENING_POINT': return meanFormula('BITUMEN_SOFTENING_POINT', [Number(inputs.temperature1), Number(inputs.temperature2)], '°C', '(temperature 1 + temperature 2) ÷ 2');
    case 'BITUMEN_SPECIFIC_GRAVITY': return { formulaKey: 'BITUMEN_SPECIFIC_GRAVITY', formulaVersion: '1', value: (Number(inputs.c) - Number(inputs.a)) / ((Number(inputs.b) - Number(inputs.a)) - (Number(inputs.d) - Number(inputs.c))), unit: '', inputs, breakdown: '(c − a) ÷ [(b − a) − (d − c)]' };
    case 'BITUMEN_VISCOSITY': return { formulaKey: 'BITUMEN_VISCOSITY', formulaVersion: '1', value: Number(inputs.flowTime), unit: 's', inputs, breakdown: 'time for 50 ml to flow through the selected orifice' };
    case 'BITUMEN_FLASH_FIRE': return { formulaKey: 'BITUMEN_FLASH_FIRE', formulaVersion: '1', value: Number(inputs.flashTemperature), unit: '°C', inputs, breakdown: 'flash and fire temperatures are reported separately' };
    case 'COMPACTING_FACTOR': return { formulaKey: 'COMPACTING_FACTOR', formulaVersion: '1', value: Number(inputs.partiallyCompactedMass) / Number(inputs.fullyCompactedMass), unit: '', inputs, breakdown: 'partially compacted mass ÷ fully compacted mass' };
    case 'CONCRETE_FLEXURAL_STRENGTH': return { formulaKey: 'CONCRETE_FLEXURAL_STRENGTH', formulaVersion: '1', value: (Number(inputs.failureLoad) * Number(inputs.span)) / (Number(inputs.width) * Number(inputs.depth) * Number(inputs.depth)), unit: 'MPa', inputs, breakdown: 'failure load × span ÷ (width × depth²), with units normalized before calculation' };
    case 'CONCRETE_SPLITTING_TENSILE': return { formulaKey: 'CONCRETE_SPLITTING_TENSILE', formulaVersion: '1', value: (2 * Number(inputs.failureLoad)) / (Math.PI * Number(inputs.length) * Number(inputs.diameter)), unit: 'MPa', inputs, breakdown: '2 × failure load ÷ (π × length × diameter), with units normalized before calculation' };
    case 'UPV': return { formulaKey: 'UPV', formulaVersion: '1', value: Number(inputs.pathLength) / Number(inputs.transitTime), unit: 'km/s', inputs, breakdown: 'path length ÷ transit time, with units normalized before calculation' };
    case 'REBOUND_MEAN': return meanFormula('REBOUND_MEAN', [Number(inputs.rebound1), Number(inputs.rebound2), Number(inputs.rebound3)], '', '(sum of rebound readings) ÷ 3');
    case 'BITUMEN_SOLUBILITY': return ratioFormula('BITUMEN_SOLUBILITY', Number(inputs.initialMass) - Number(inputs.insolubleMass), Number(inputs.initialMass), '%', '(initial mass − insoluble mass) ÷ initial mass × 100');
    case 'FIELD_DRY_DENSITY': return dryDensityFromMoisture(Number(inputs.wetDensity), Number(inputs.waterPercent));
    case 'SOIL_SPECIFIC_GRAVITY': return { formulaKey: 'SOIL_SPECIFIC_GRAVITY', formulaVersion: '1', value: Number(inputs.soilMass) / ((Number(inputs.waterMass) - Number(inputs.pycnometerMass)) - (Number(inputs.soilWaterMass) - Number(inputs.pycnometerMass))), unit: '', inputs, breakdown: 'soil mass ÷ equivalent water mass' };
    case 'AGGREGATE_SPECIFIC_GRAVITY_ABSORPTION': {
      const a = Number(inputs.a); const b = Number(inputs.b); const c = Number(inputs.c); const d = Number(inputs.d);
      const bulk = c / (b - a); const apparent = c / (c + a - d); const absorption = ((c - a) / a) * 100;
      return { formulaKey: 'AGGREGATE_SPECIFIC_GRAVITY_ABSORPTION', formulaVersion: '1', value: bulk, unit: '', inputs, breakdown: `Bulk specific gravity = c ÷ (b − a) = ${bulk.toFixed(4)}; apparent specific gravity = c ÷ (c + a − d) = ${apparent.toFixed(4)}; water absorption = (c − a) ÷ a × 100 = ${absorption.toFixed(4)}%.` };
    }
    case 'TEN_PERCENT_FINES': return { formulaKey: 'TEN_PERCENT_FINES', formulaVersion: '1', value: Number(inputs.loadAtTenPercent), unit: 'kN', inputs, breakdown: 'Report the load corresponding to ten-percent fines; penetration and sieve grading are retained as raw observations.' };
    case 'SURFACE_MOISTURE': return ratioFormula('SURFACE_MOISTURE', Number(inputs.containerSampleWaterMass) - Number(inputs.containerWaterMass) - Number(inputs.sampleMass), Number(inputs.sampleMass), '%', '(container + sample + water − container + water − sample) ÷ sample × 100');
    case 'CEMENT_CONSISTENCY': return { formulaKey: 'CEMENT_CONSISTENCY', formulaVersion: '1', value: Number(inputs.waterPercent), unit: '%', inputs, breakdown: 'Water percentage at the handbook-specified Vicat penetration; penetration is retained for verification.' };
    case 'CEMENT_BLAINE': return { formulaKey: 'CEMENT_BLAINE', formulaVersion: '1', value: Number(inputs.specificSurface) || Number(inputs.apparatusConstant) * Math.sqrt(Number(inputs.flowTime)), unit: 'cm²/g', inputs, breakdown: 'Specific surface is reported from the supplied handbook apparatus calculation; if not entered, apparatus constant × √(flow time) is shown.' };
    case 'CEMENT_AUTOCLAVE': return ratioFormula('CEMENT_AUTOCLAVE', Number(inputs.finalLength) - Number(inputs.initialLength), Number(inputs.initialLength), '%', '(final length − initial length) ÷ initial length × 100');
    case 'PROCTOR_CURVE': return dryDensityFromMoisture((Number(inputs.mouldSoilMass) - Number(inputs.mouldMass)) / Number(inputs.mouldVolume), Number(inputs.waterPercent));
    case 'RELATIVE_DENSITY': return { formulaKey: 'RELATIVE_DENSITY', formulaVersion: '1', value: ((Number(inputs.maximumVoidRatio) - Number(inputs.fieldVoidRatio)) / (Number(inputs.maximumVoidRatio) - Number(inputs.minimumVoidRatio))) * 100, unit: '%', inputs, breakdown: '(maximum void ratio − field void ratio) ÷ (maximum void ratio − minimum void ratio) × 100' };
    case 'ORGANIC_MATTER': return ratioFormula('ORGANIC_MATTER', Number(inputs.standardizationVolume) - Number(inputs.testVolume), Number(inputs.standardizationVolume), '%', '(standardization titration volume − test titration volume) ÷ standardization volume × 100; apply the handbook factor if prescribed for the reagent batch');
    case 'SOIL_CLASSIFICATION': return { formulaKey: 'SOIL_CLASSIFICATION', formulaVersion: '1', value: Number(inputs.plasticityIndex) || Number(inputs.liquidLimit), unit: '%', inputs, breakdown: 'Classification is determined from the supplied sieve and Atterberg observations; the chart/classification text remains the controlling conclusion.' };
    case 'STEEL_TENSILE': return ratioFormula('STEEL_TENSILE', Number(inputs.finalGaugeLength) - Number(inputs.originalGaugeLength), Number(inputs.originalGaugeLength), '%', '(final gauge length − original gauge length) ÷ original gauge length × 100; tensile strength is maximum force ÷ original area');
    case 'WATER_SOLIDS': return ratioFormula('WATER_SOLIDS', Number(inputs.dishResidueMass) - Number(inputs.dishMass), Number(inputs.sampleVolume), 'mg/L', '(dish + dried residue − empty dish) ÷ sample volume, converted to mg/L');
    case 'WATER_ACIDITY': return { formulaKey: 'WATER_ACIDITY', formulaVersion: '1', value: (Number(inputs.titrantVolume) * Number(inputs.acidFactor) * 1000) / Number(inputs.sampleVolume), unit: 'mg/L as CaCO₃', inputs, breakdown: 'titrant volume × acid factor × 1000 ÷ sample volume' };
    case 'WATER_TOTAL_HARDNESS': return { formulaKey: 'WATER_TOTAL_HARDNESS', formulaVersion: '1', value: (Number(inputs.titrantVolume) * Number(inputs.titrantFactor) * 1000) / Number(inputs.sampleVolume), unit: 'mg/L as CaCO₃', inputs, breakdown: 'EDTA titrant volume × titrant factor × 1000 ÷ sample volume' };
    case 'WATER_SULPHATE': return { formulaKey: 'WATER_SULPHATE', formulaVersion: '1', value: Number(inputs.hardnessA) + Number(inputs.bariumVolumeB) - Number(inputs.correctionC), unit: 'mg/L', inputs, breakdown: 'Handbook A/B/C sulphate worksheet: A + B − C. Confirm the recorded reagent factor and unit conversion in the review step.' };
    case 'WATER_ALKALINITY': return { formulaKey: 'WATER_ALKALINITY', formulaVersion: '1', value: (10 * Number(inputs.titrationVolume) * Number(inputs.acidFactor || 1) * 1000) / Number(inputs.sampleVolume), unit: 'mg/L as CaCO₃', inputs, breakdown: 'Handbook titration setup: 10 × V × acid factor × 1000 ÷ sample volume' };
    case 'WATER_CHLORIDE': return { formulaKey: 'WATER_CHLORIDE', formulaVersion: '1', value: 1000 * Number(inputs.silverNitrateVolume) * Number(inputs.chlorideFactor), unit: 'mg/L', inputs, breakdown: '1000 × silver nitrate volume × chloride factor' };
    case 'MARSHALL_ANALYSIS': return { formulaKey: 'MARSHALL_ANALYSIS', formulaVersion: '1', value: Number(inputs.optimumBinderContent) || Number(inputs.binderContent), unit: '% binder', inputs, breakdown: 'Optimum binder content is the average of the handbook-selected binder contents at maximum stability, maximum bulk density and target air voids. Enter the selected optimum value after those plotted observations are reviewed.' };
  }
  throw new Error(`Unsupported calculation formula: ${key}`);
}
