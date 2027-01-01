/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

for (const name of ['.env.local', '.env']) {
  const file = path.join(process.cwd(), name);
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = (match[2] || '').trim().replace(/^['"]|['"]$/g, '');
  }
}
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL must be configured.');

const p = (code, name, unit = null, type = 'NUMBER') => ({ code, name, referenceUnit: unit, inputType: type, required: true, description: `Book observation: ${name}.` });
const t = (code, name) => p(code, name, null, 'TEXT');
const s = (code, name, options) => ({ ...p(code, name, null, 'SELECT'), options });
const supplemental = 'Handbook of Material Testing, IRICEN, 2022';
const row = (code, name, family, group, params, methods, formula = null, book = 'Handbook of field laboratory testing final 2025') => ({
  code, name, family, group, methods: methods.map(([id, label]) => ({ code: id, name: label, source: book })),
  parameters: params, formula, book, sourceBook: book, acceptance: 'REVIEW_REQUIRED', template: { title: name, includeRawObservations: true, includeCalculations: true, includeConclusion: true },
});

const hb = [
  row('HB_AGG_SIEVE','Sieve analysis','COARSE_AGGREGATE','Aggregate testing',[p('sample_mass','Total dry sample mass','g'),t('sieve_size','Sieve designation / nominal size'),p('retained_mass','Mass retained on each sieve','g','TEXT'),p('pan_mass','Mass in pan','g'),s('grading_selection','Grading table / zone',['coarse','fine','all_in'])],[['coarse','Coarse aggregate'],['fine','Fine aggregate'],['all_in','All-in aggregate']],'GRADING_PERCENTAGES'),
  row('HB_AGG_FLAKINESS','Flakiness index','COARSE_AGGREGATE','Aggregate testing',[p('total_mass','Total sample mass','g'),p('flaky_mass','Mass of flaky particles','g'),t('sieve_fractions','Sieve fractions tested')],[['standard','Flakiness gauge method']],'FLAKINESS_INDEX'),
  row('HB_AGG_ELONGATION','Elongation index','COARSE_AGGREGATE','Aggregate testing',[p('total_mass','Total sample mass','g'),p('elongated_mass','Mass of elongated particles','g'),t('sieve_fractions','Sieve fractions tested')],[['standard','Length gauge method']],'ELONGATION_INDEX'),
  row('HB_AGG_FINER_75','Material finer than 75 micron / silt content','FINE_AGGREGATE','Aggregate testing',[p('dry_mass','Dry sample mass','g'),p('washed_retained_mass','Mass retained after washing','g'),p('passing_mass','Material passing 75 micron','g')],[['75_micron','75 micron washing / sieving']],'FINES_PERCENT'),
  row('HB_AGG_SPECIFIC_GRAVITY','Aggregate specific gravity and water absorption','COARSE_AGGREGATE','Aggregate testing',[s('aggregate_method','Aggregate method',['coarse','fine']),p('a','Container / pycnometer mass','g'),p('b','Saturated sample / filled container mass','g'),p('c','Saturated surface-dry sample mass','g'),p('d','Sample plus water / pycnometer mass','g')],[['coarse','Coarse aggregate procedure'],['fine','Fine aggregate pycnometer procedure']],'AGGREGATE_SPECIFIC_GRAVITY_ABSORPTION'),
  row('HB_AGG_BULK_DENSITY','Bulk density and voids','COARSE_AGGREGATE','Aggregate testing',[p('container_mass','Empty container mass','kg'),p('container_filled_mass','Container plus aggregate mass','kg'),p('container_volume','Container volume','m3'),p('specific_gravity','Specific gravity')],[['loose','Loose bulk density'],['compacted','Compacted bulk density']],'BULK_DENSITY_VOIDS'),
  row('HB_AGG_IMPACT','Aggregate impact value','COARSE_AGGREGATE','Aggregate testing',[p('oven_dry_fraction_mass','Oven-dry fraction mass','g'),p('fines_mass','Mass passing 2.36 mm after impact','g')],[['standard','Aggregate impact machine']],'AGGREGATE_IMPACT_VALUE'),
  row('HB_AGG_ABRASION','Los Angeles abrasion value','COARSE_AGGREGATE','Aggregate testing',[p('initial_mass','Initial test sample mass','g'),p('retained_mass','Mass retained after test','g'),t('grading','Machine grading / charge')],[['los_angeles','Los Angeles machine']],'LOS_ANGELES_ABRASION'),
  row('HB_AGG_CRUSHING','Aggregate crushing value','COARSE_AGGREGATE','Aggregate testing',[p('original_mass','Original sample mass','g'),p('fines_mass','Mass passing specified sieve after crushing','g'),t('sieve_size','Test sieve / nominal size')],[['standard','Compression cylinder method']],'AGGREGATE_CRUSHING_VALUE'),
  row('HB_AGG_TEN_PERCENT_FINES','Ten-percent fines value','COARSE_AGGREGATE','Aggregate testing',[p('sample_mass','Test sample mass','g'),p('penetration','Plunger penetration','mm'),p('load_at_ten_percent','Load at ten-percent fines','kN'),t('sieve_size','Test sieve / nominal size')],[['standard','Ten-percent fines load method']],'TEN_PERCENT_FINES'),
  row('HB_AGG_SURFACE_MOISTURE','Surface moisture of aggregate','FINE_AGGREGATE','Aggregate testing',[p('container_water_mass','Container filled with water mass','g'),p('sample_mass','Wet sample mass','g'),p('container_sample_water_mass','Container, sample and water mass','g'),p('specific_gravity','Specific gravity')],[['fine','Fine aggregate flask method'],['coarse','Coarse aggregate adaptation']],'SURFACE_MOISTURE'),
  row('HB_CEMENT_FINENESS','Cement fineness by 90-micron sieve','CEMENT_SCM','Cement testing',[p('initial_mass','Initial cement mass','g'),p('residue_mass','Residue retained on 90 micron sieve','g'),s('cement_type','Cement type',['ordinary_portland','rapid_hardening','other'])],[['90_micron','90 micron sieve']],'CEMENT_FINENESS'),
  row('HB_CEMENT_CONSISTENCY','Cement standard consistency','CEMENT_SCM','Cement testing',[p('cement_mass','Cement mass','g'),p('water_percent','Water added','%'),p('penetration','Vicat plunger penetration','mm')],[['vicat','Vicat apparatus']],'CEMENT_CONSISTENCY'),
  row('HB_CEMENT_SETTING','Initial and final setting time of cement','CEMENT_SCM','Cement testing',[p('mixing_time','Time of mixing water','min'),p('initial_setting_time','Initial setting time','min'),p('final_setting_time','Final setting time','min'),p('consistency_percent','Standard consistency water','%')],[['vicat','Vicat setting-time method']],'CEMENT_SETTING_TIME'),
  row('HB_CEMENT_COMPRESSIVE','Cement mortar cube compressive strength','CEMENT_SCM','Cement testing',[p('failure_load','Failure load','kN'),p('loaded_area','Loaded area','mm2'),p('age_days','Age of specimen','day'),p('average_strength','Average strength','MPa')],[['mortar_cube','Cement mortar cube test']],'COMPRESSIVE_STRENGTH_LOAD_AREA'),
  row('HB_CEMENT_SOUNDNESS','Cement soundness','CEMENT_SCM','Cement testing',[s('soundness_method','Soundness method',['le_chatelier','autoclave']),p('initial_reading','Initial length / indicator reading','mm'),p('final_reading','Final length / indicator reading','mm'),p('expansion','Expansion','mm')],[['le_chatelier','Le-Chatelier method'],['autoclave','Autoclave method']],'CEMENT_SOUNDNESS'),
  row('HB_CONCRETE_SLUMP','Fresh concrete slump','FRESH_CONCRETE','Concrete testing',[p('cone_height','Slump cone height','mm'),p('settled_height','Settled concrete height','mm'),p('slump','Measured slump','mm'),t('mix_design_slump','Approved mix-design slump')],[['slump','Slump cone test']],'CONCRETE_SLUMP'),
  row('HB_CONCRETE_COMPRESSIVE','Concrete cube compressive strength','HARDENED_CONCRETE','Concrete testing',[p('failure_load','Failure load','kN'),p('loaded_area','Loaded area','mm2'),p('age_days','Age of cube','day'),p('average_strength','Average strength','MPa'),t('statistical_summary','Statistical analysis')],[['cube','Concrete cube test']],'COMPRESSIVE_STRENGTH_LOAD_AREA'),
  row('HB_BRICK_COMPRESSIVE','Burnt clay brick compressive strength','BRICKS_MASONRY','Burnt clay brick testing',[p('failure_load','Failure load','kN'),p('bed_area','Average bed-face area','mm2'),p('strength','Compressive strength','MPa'),s('brick_class','Brick class',['class_i','class_ii','other'])],[['brick','Brick compressive strength']],'COMPRESSIVE_STRENGTH_LOAD_AREA'),
  row('HB_BRICK_ABSORPTION','Burnt clay brick water absorption','BRICKS_MASONRY','Burnt clay brick testing',[p('dry_mass','Dry brick mass','g'),p('wet_mass','Wet brick mass','g'),p('absorption_percent','Water absorption','%'),s('brick_class','Brick class',['class_i','class_ii','other'])],[['brick','Brick water absorption']],'WATER_ABSORPTION'),
  row('HB_BRICK_EFFLORESCENCE','Burnt clay brick efflorescence','BRICKS_MASONRY','Burnt clay brick testing',[s('efflorescence','Efflorescence classification',['nil','slight','moderate','heavy','serious']),t('observation','Visual observation')],[['visual','Two-evaporation visual method']]),
  row('HB_SOIL_WATER_CONTENT','Soil water content','SOIL_EARTHWORK','Soil testing',[p('wet_mass','Wet soil mass','g'),p('dry_mass','Dry soil mass','g'),p('container_mass','Container mass','g')],[['oven','Oven drying method'],['calcium_carbide','Calcium-carbide moisture meter']],'MOISTURE_CONTENT'),
  row('HB_SOIL_STANDARD_PROCTOR','Standard Proctor light compaction','SOIL_EARTHWORK','Soil testing',[p('mould_mass','Empty mould mass','g'),p('mould_soil_mass','Mould plus compacted soil mass','g'),p('mould_volume','Mould volume','cm3'),p('water_percent','Water content','%'),p('dry_density','Dry density','g/cm3')],[['light','Light compaction']],'PROCTOR_CURVE'),
  row('HB_SOIL_MODIFIED_PROCTOR','Modified Proctor heavy compaction','SOIL_EARTHWORK','Soil testing',[p('mould_mass','Empty mould mass','g'),p('mould_soil_mass','Mould plus compacted soil mass','g'),p('mould_volume','Mould volume','cm3'),p('water_percent','Water content','%'),p('dry_density','Dry density','g/cm3')],[['heavy','Heavy compaction']],'PROCTOR_CURVE'),
  row('HB_SOIL_GRAIN_SIZE','Grain-size analysis of soil','SOIL_EARTHWORK','Soil testing',[p('sample_mass','Total dry sample mass','g'),p('retained_mass','Mass retained on each sieve','g','TEXT'),p('passing_75_micron','Percentage passing 75 micron','%'),t('grain_curve','Grain-size curve observations')],[['sieve','Sieve analysis'],['hydrometer','Fine fraction method']],'GRADING_PERCENTAGES'),
  row('HB_SOIL_ATTERBERG','Atterberg limits','SOIL_EARTHWORK','Soil testing',[p('liquid_limit','Liquid limit','%'),p('plastic_limit','Plastic limit','%'),p('plasticity_index','Plasticity index','%'),t('blows_or_penetration','Liquid-limit readings')],[['casagrande','Casagrande liquid-limit method']],'PLASTICITY_INDEX'),
  row('HB_SOIL_ORGANIC','Organic matter in soil','SOIL_EARTHWORK','Soil testing',[p('sample_mass','Oven-dry soil sample mass','g'),p('standardization_volume','Standardization titration volume','ml'),p('test_volume','Test titration volume','ml'),p('organic_matter_percent','Organic matter','%')],[['dichromate','Organic carbon titration']],'ORGANIC_MATTER'),
  row('HB_SOIL_RELATIVE_DENSITY','Relative density of soil','SOIL_EARTHWORK','Soil testing',[p('minimum_void_ratio','Minimum void ratio'),p('maximum_void_ratio','Maximum void ratio'),p('field_void_ratio','Field void ratio')],[['density_index','Density-index method']],'RELATIVE_DENSITY'),
  row('HB_SOIL_CBR','California Bearing Ratio','SOIL_EARTHWORK','Soil testing',[p('load_2_5','Load at 2.5 mm penetration','kN'),p('load_5','Load at 5.0 mm penetration','kN'),p('standard_load_2_5','Standard load at 2.5 mm','kN'),p('standard_load_5','Standard load at 5.0 mm','kN'),s('condition','Test condition',['unsoaked','soaked'])],[['unsoaked','Unsoaked CBR'],['soaked','Soaked CBR']],'CBR'),
  row('HB_SOIL_CLASSIFICATION','Soil classification','SOIL_EARTHWORK','Soil testing',[p('passing_75_micron','Percentage passing 75 micron','%'),p('passing_4_75_mm','Percentage passing 4.75 mm','%'),p('liquid_limit','Liquid limit','%'),p('plasticity_index','Plasticity index','%'),t('classification_observation','Classification observation')],[['unified','Laboratory classification procedure']],'SOIL_CLASSIFICATION'),
  row('HB_SOIL_SAND_REPLACEMENT','Sand replacement field density','SOIL_EARTHWORK','Soil testing',[p('hole_mass_sand','Mass of sand filling hole','g'),p('sand_unit_weight','Calibration sand unit weight','g/cm3'),p('wet_soil_mass','Wet soil excavated','g'),p('water_percent','Water content','%'),p('mdd','Maximum dry density','g/cm3')],[['small_pouring','Small pouring cylinder'],['large_pouring','Large pouring cylinder']],'FIELD_DRY_DENSITY'),
  row('HB_SOIL_CORE_CUTTER','Core cutter field density','SOIL_EARTHWORK','Soil testing',[p('soil_cutter_mass','Soil plus cutter mass','g'),p('cutter_mass','Empty cutter mass','g'),p('cutter_volume','Cutter volume','cm3'),p('water_percent','Water content','%'),p('mdd','Maximum dry density','g/cm3')],[['core_cutter','Core cutter method']],'FIELD_DRY_DENSITY'),
  row('HB_SOIL_SPECIFIC_GRAVITY','Specific gravity of soil','SOIL_EARTHWORK','Soil testing',[p('pycnometer_mass','Empty pycnometer mass','g'),p('soil_mass','Soil mass','g'),p('soil_water_mass','Pycnometer plus soil and water mass','g'),p('water_mass','Pycnometer filled with water mass','g')],[['pycnometer','Pycnometer method']],'SOIL_SPECIFIC_GRAVITY'),
  row('HB_SOIL_FREE_SWELL','Differential free swell','SOIL_EARTHWORK','Soil testing',[p('dry_soil_volume','Volume of dry soil','ml'),p('swollen_soil_volume','Volume after swelling','ml'),p('free_swell_index','Free swell index','%')],[['free_swell','Differential free-swell method']],'DIFFERENTIAL_FREE_SWELL'),
  row('HB_BIT_PENETRATION','Bitumen penetration','BITUMEN','Bitumen testing',[p('initial_reading','Initial penetration reading','0.1 mm'),p('final_reading','Final penetration reading','0.1 mm'),p('mean_penetration','Mean penetration','0.1 mm'),p('test_temperature','Test temperature','°C')],[['penetration','Penetration test']],'BITUMEN_PENETRATION'),
  row('HB_BIT_DUCTILITY','Bitumen ductility','BITUMEN','Bitumen testing',[p('break_distance_1','Break distance specimen 1','cm'),p('break_distance_2','Break distance specimen 2','cm'),p('break_distance_3','Break distance specimen 3','cm'),p('mean_ductility','Mean ductility','cm')],[['ductility','Ductility test']],'BITUMEN_DUCTILITY'),
  row('HB_BIT_SOFTENING','Bitumen softening point','BITUMEN','Bitumen testing',[p('temperature_1','Ring and ball temperature 1','°C'),p('temperature_2','Ring and ball temperature 2','°C'),p('mean_temperature','Mean softening point','°C')],[['ring_ball','Ring-and-ball method']],'BITUMEN_SOFTENING_POINT'),
  row('HB_BIT_SPECIFIC_GRAVITY','Bitumen specific gravity','BITUMEN','Bitumen testing',[p('a','Bottle mass','g'),p('b','Bottle plus water mass','g'),p('c','Bottle plus bitumen mass','g'),p('d','Bottle plus bitumen and water mass','g')],[['pycnometer','Pyknometer method'],['balance','Balance method']],'BITUMEN_SPECIFIC_GRAVITY'),
  row('HB_BIT_VISCOSITY','Bitumen viscosity','BITUMEN','Bitumen testing',[p('flow_time','Flow time for 50 ml','s'),p('test_temperature','Test temperature','°C'),p('orifice_diameter','Orifice diameter','mm'),t('bitumen_grade','Bitumen grade')],[['orifice','Orifice viscometer']],'BITUMEN_VISCOSITY'),
  row('HB_BIT_FLASH_FIRE','Bitumen flash and fire point','BITUMEN','Bitumen testing',[p('flash_temperature','Flash point temperature','°C'),p('fire_temperature','Fire point temperature','°C'),s('apparatus','Apparatus',['pensky_martens_closed','open_cup'])],[['flash_fire','Flash and fire point test']],'BITUMEN_FLASH_FIRE'),
  row('HB_BIT_MARSHALL','Marshall stability and mix design','BITUMEN','Bitumen testing',[p('binder_content','Binder content','%'),p('stability','Marshall stability','kN'),p('flow','Flow value','mm'),p('bulk_density','Bulk density','g/cm3'),p('air_voids','Air voids','%'),p('vma','Voids in mineral aggregate','%'),p('vfb','Voids filled with bitumen','%')],[['marshall','Marshall method']],'MARSHALL_ANALYSIS'),
  row('HB_WATER_HARDNESS','Total hardness of water','CONSTRUCTION_WATER','Water testing',[p('sample_volume','Sample volume','ml'),p('titrant_volume','EDTA titrant volume','ml'),p('titrant_factor','Titrant factor')],[['edta','EDTA titration']],'WATER_TOTAL_HARDNESS'),
  row('HB_WATER_SULPHATE','Sulphate content of water','CONSTRUCTION_WATER','Water testing',[p('hardness_a','Total hardness input A','mg/L'),p('barium_volume_b','Barium chloride volume B','ml'),p('correction_c','Correction volume C','ml')],[['barium','Barium chloride method']],'WATER_SULPHATE'),
  row('HB_WATER_ALKALINITY','Total alkalinity of water','CONSTRUCTION_WATER','Water testing',[p('titration_volume','Titration volume V','ml'),p('sample_volume','Sample volume','ml'),p('acid_factor','Acid factor')],[['titration','Alkalinity titration']],'WATER_ALKALINITY'),
  row('HB_WATER_PH','Water pH','CONSTRUCTION_WATER','Water testing',[p('ph_value','pH reading'),t('water_use','Water use')],[['electrometric','Electrometric pH method']]),
  row('HB_WATER_CHLORIDE','Chloride content of water','CONSTRUCTION_WATER','Water testing',[p('silver_nitrate_volume','Silver nitrate volume V1','ml'),p('chloride_factor','Chloride factor f','mg/ml'),p('sample_volume','Sample volume','ml')],[['argentometric','Silver nitrate titration']],'WATER_CHLORIDE'),
];

const supplementalRows = [
  row('SUP_CEMENT_BLAINE','Cement fineness by Blaine air permeability','CEMENT_SCM','Supplementary cement testing',[p('bed_porosity','Compacted bed porosity'),p('cement_density','Cement density','g/cm3'),p('flow_time','Air-flow time','s'),p('apparatus_constant','Apparatus constant'),p('specific_surface','Specific surface','cm2/g')],[['blaine','Blaine air permeability']],'CEMENT_BLAINE', supplemental),
  row('SUP_CEMENT_AUTOCLAVE','Cement soundness by autoclave','CEMENT_SCM','Supplementary cement testing',[p('initial_length','Initial specimen length','mm'),p('final_length','Final specimen length','mm'),p('expansion_percent','Expansion','%')],[['autoclave','Autoclave soundness method']],'CEMENT_AUTOCLAVE', supplemental),
  row('SUP_STEEL_TENSILE','Reinforcement steel tensile test','REINFORCEMENT_STEEL','Supplementary reinforcement steel testing',[p('original_gauge_length','Original gauge length','mm'),p('final_gauge_length','Final gauge length','mm'),p('maximum_force','Maximum force','kN'),p('original_area','Original cross-sectional area','mm2'),p('yield_strength','Yield / proof strength','MPa'),p('tensile_strength','Tensile strength','MPa')],[['tensile','Tensile test']],'STEEL_TENSILE', supplemental),
  row('SUP_STEEL_BEND','Reinforcement steel bend test','REINFORCEMENT_STEEL','Supplementary reinforcement steel testing',[p('bar_diameter','Bar diameter','mm'),p('mandrel_diameter','Mandrel diameter','mm'),s('surface_result','Surface result',['acceptable','crack','fracture'])],[['bend','Bend test']],null, supplemental),
  row('SUP_STEEL_REBEND','Reinforcement steel re-bend test','REINFORCEMENT_STEEL','Supplementary reinforcement steel testing',[p('bar_diameter','Bar diameter','mm'),p('mandrel_diameter','Mandrel diameter','mm'),s('surface_result','Surface result',['acceptable','crack','fracture'])],[['rebend','Re-bend test']],null, supplemental),
  row('SUP_WATER_SOLIDS','Water total suspended and total solids','CONSTRUCTION_WATER','Supplementary water testing',[p('sample_volume','Sample volume','ml'),p('dish_mass','Empty dish mass','g'),p('dish_residue_mass','Dish plus dried residue mass','g'),p('suspended_solids','Total suspended solids','mg/L'),p('total_solids','Total solids','mg/L')],[['gravimetric','Gravimetric solids method']], 'WATER_SOLIDS', supplemental),
  row('SUP_WATER_ACIDITY','Water acidity','CONSTRUCTION_WATER','Supplementary water testing',[p('sample_volume','Sample volume','ml'),p('titrant_volume','Titrant volume','ml'),p('acid_factor','Acid factor'),p('acidity','Acidity as CaCO3','mg/L')],[['titration','Acidity titration']], 'WATER_ACIDITY', supplemental),
  row('SUP_CONCRETE_COMPACTION','Fresh concrete compacting factor','FRESH_CONCRETE','Supplementary fresh concrete testing',[p('partially_compacted_mass','Partially compacted concrete mass','kg'),p('fully_compacted_mass','Fully compacted concrete mass','kg')],[['compacting_factor','Compacting factor test']], 'COMPACTING_FACTOR', supplemental),
  row('SUP_CONCRETE_VEE_BEE','Fresh concrete Vee-Bee consistency','FRESH_CONCRETE','Supplementary fresh concrete testing',[p('vee_bee_time','Vee-Bee remoulding time','s'),t('remoulding_observation','Remoulding observation')],[['vee_bee','Vee-Bee consistometer']],null, supplemental),
  row('SUP_CONCRETE_FLEXURAL','Concrete flexural strength','HARDENED_CONCRETE','Supplementary hardened concrete testing',[p('failure_load','Failure load','kN'),p('span','Span','mm'),p('width','Specimen width','mm'),p('depth','Specimen depth','mm'),s('failure_location','Failure location',['middle_third','outside_middle_third'])],[['beam','Flexural strength test']], 'CONCRETE_FLEXURAL_STRENGTH', supplemental),
  row('SUP_CONCRETE_SPLIT','Concrete splitting tensile strength','HARDENED_CONCRETE','Supplementary hardened concrete testing',[p('failure_load','Failure load','kN'),p('length','Cylinder length','mm'),p('diameter','Cylinder diameter','mm')],[['splitting','Splitting tensile test']], 'CONCRETE_SPLITTING_TENSILE', supplemental),
  row('SUP_CONCRETE_PERMEABILITY','Concrete permeability / water penetration','HARDENED_CONCRETE','Supplementary hardened concrete testing',[p('water_pressure','Water pressure','MPa'),p('test_duration','Test duration','h'),p('penetration_depth','Maximum penetration depth','mm'),t('method','Permeability method')],[['is_3085','IS 3085 method'],['irs_cbc','IRS:CBC method']],null, supplemental),
  row('SUP_CONCRETE_REBOUND','Concrete rebound hammer test','HARDENED_CONCRETE','Supplementary hardened concrete testing',[p('rebound_1','Rebound reading 1'),p('rebound_2','Rebound reading 2'),p('rebound_3','Rebound reading 3'),p('mean_rebound','Mean rebound number'),t('conversion_chart','Conversion chart/reference')],[['rebound','Rebound hammer']], 'REBOUND_MEAN', supplemental),
  row('SUP_CONCRETE_UPV','Concrete ultrasonic pulse velocity','HARDENED_CONCRETE','Supplementary hardened concrete testing',[p('path_length','Pulse path length','mm'),p('transit_time','Transit time','us'),p('pulse_velocity','Pulse velocity','km/s'),s('path_type','Path type',['direct','semi_direct','indirect'])],[['upv','Ultrasonic pulse velocity']], 'UPV', supplemental),
  row('SUP_BIT_ABSOLUTE_VISCOSITY','Bitumen absolute viscosity','BITUMEN','Supplementary bitumen testing',[p('viscosity_reading','Absolute viscosity reading','Pa.s'),p('test_temperature','Test temperature','°C')],[['absolute_viscosity','Absolute viscosity']],null, supplemental),
  row('SUP_BIT_KINEMATIC_VISCOSITY','Bitumen kinematic viscosity','BITUMEN','Supplementary bitumen testing',[p('viscosity_reading','Kinematic viscosity reading','mm2/s'),p('test_temperature','Test temperature','°C')],[['kinematic_viscosity','Kinematic viscosity']],null, supplemental),
  row('SUP_BIT_SOLUBILITY','Bitumen solubility in trichloroethylene','BITUMEN','Supplementary bitumen testing',[p('initial_mass','Initial dry bitumen mass','g'),p('insoluble_mass','Insoluble residue mass','g'),p('solubility_percent','Solubility','%')],[['trichloroethylene','Solubility in trichloroethylene']], 'BITUMEN_SOLUBILITY', supplemental),
];
const workflows = hb.concat(supplementalRows);

 (async () => {
const pool = new Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 30000, keepAlive: true });
const existing = await pool.query('SELECT count(*)::int AS count FROM book_test_workflows');
if (existing.rows[0]?.count >= workflows.length && process.env.FORCE_HANDBOOK_WORKFLOW_SEED !== '1') {
  console.log(`Handbook workflow catalog already contains ${existing.rows[0].count} workflows.`);
  await pool.end();
  return;
}
const client = await pool.connect();
try {
  await client.query('BEGIN');
  for (const w of workflows) {
    await client.query(`INSERT INTO book_test_workflows
      (code, source_priority, source_book, material_family, name, group_name, methods, parameters, formula_key, report_section, report_template, acceptance_mode, source_note)
      VALUES ($1::varchar, CASE WHEN $1::varchar LIKE 'HB_%' THEN 1 ELSE 2 END, $2,$3,$4,$5,$6::jsonb,$7::jsonb,$8,$4,$9::jsonb,$10,$11)
      ON CONFLICT (code) DO UPDATE SET source_book=EXCLUDED.source_book,material_family=EXCLUDED.material_family,name=EXCLUDED.name,
      group_name=EXCLUDED.group_name,methods=EXCLUDED.methods,parameters=EXCLUDED.parameters,formula_key=EXCLUDED.formula_key,
      report_template=EXCLUDED.report_template,acceptance_mode=EXCLUDED.acceptance_mode,source_note=EXCLUDED.source_note,updated_at=NOW()`,
      [w.code,w.book,w.family,w.name,w.group,JSON.stringify(w.methods),JSON.stringify(w.parameters),w.formula,JSON.stringify(w.template),w.acceptance,w.sourceBook]);
    const def = await client.query(`INSERT INTO test_definitions
      (code,name,description,material_family,verification_status,purpose,formula_key,formula_version,source_notes,definition_kind,test_scope,book_workflow_code)
      VALUES ($1,$2,$3,$4,'NEEDS_VERIFICATION',$5,$6,'1',$7,'PREDEFINED','LABORATORY',$1)
      ON CONFLICT (code) DO UPDATE SET name=EXCLUDED.name,description=EXCLUDED.description,material_family=EXCLUDED.material_family,
      formula_key=EXCLUDED.formula_key,formula_version=EXCLUDED.formula_version,source_notes=EXCLUDED.source_notes,book_workflow_code=EXCLUDED.book_workflow_code,updated_at=NOW()
      RETURNING id`, [w.code,w.name,`Book-controlled workflow for ${w.name}.`,w.family,'Select the book method and enter the displayed observations.',w.formula,`Source controlled: ${w.book}.`]);
    const id = def.rows[0].id;
    await client.query(`INSERT INTO test_definition_materials (test_definition_id,material_category_id)
      SELECT $1,id FROM material_categories WHERE code=$2 ON CONFLICT DO NOTHING`, [id,w.family]);
    const v = await client.query(`INSERT INTO test_definition_versions (test_definition_id,version_no,status,source_notes,book_workflow)
      VALUES ($1,1,'NEEDS_VERIFICATION',$2,$3::jsonb)
      ON CONFLICT (test_definition_id,version_no) DO UPDATE SET source_notes=EXCLUDED.source_notes,book_workflow=EXCLUDED.book_workflow RETURNING id`,
      [id,`Primary source: ${w.book}.`,JSON.stringify({ methods:w.methods, reportTemplate:w.template })]);
    for (const [index, parameter] of w.parameters.entries()) {
      await client.query(`INSERT INTO test_definition_parameters
        (definition_version_id,code,name,description,input_type,reference_unit,accepted_units,is_required,formula_key,formula_version,sort_order)
        VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,'1',$10)
        ON CONFLICT (definition_version_id,code) DO UPDATE SET name=EXCLUDED.name,description=EXCLUDED.description,input_type=EXCLUDED.input_type,
        reference_unit=EXCLUDED.reference_unit,accepted_units=EXCLUDED.accepted_units,is_required=EXCLUDED.is_required,formula_key=EXCLUDED.formula_key,sort_order=EXCLUDED.sort_order`,
        [v.rows[0].id,parameter.code,parameter.name,parameter.description,parameter.inputType,parameter.referenceUnit,JSON.stringify(parameter.options || (parameter.referenceUnit ? [parameter.referenceUnit] : [])),parameter.required,w.formula,index]);
    }
  }
  await client.query('COMMIT');
  console.log(`Seeded ${workflows.length} handbook workflows.`);
} catch (error) { await client.query('ROLLBACK').catch(() => undefined); throw error; }
finally { client.release(); await pool.end(); }
})();
