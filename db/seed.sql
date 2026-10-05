-- ============================================================
-- Seed Data for Quality Control Site Inspection System
-- Narmada Water Resources, Water Supply & Kalpsar Department
-- Quality Control Sub-Division, Jamnagar, Gujarat
-- ============================================================

-- Clean existing data
TRUNCATE TABLE notifications, documents, reports, reinspections, issue_updates, issues,
  quality_tests, measurements, site_photos, inspection_observations, inspection_checklists,
  checklist_templates, site_visits, sites, users CASCADE;

-- ------------------------------------------------------------
-- 1. USERS
-- Password for all users is: system (hashed with bcrypt cost 10)
-- ------------------------------------------------------------
INSERT INTO users (id, email, password_hash, full_name, role, designation, phone) VALUES
  ('a0000000-0000-0000-0000-000000000001', 'admin@narmada.gujarat.gov.in', '$2b$10$O00xpLcqhG5/SED6yHyKb.u4W3l.yFjZ4qNq048NRcs4hpgNg9zke', 'Shri R. K. Patel', 'ADMIN', 'Executive Engineer (QC)', '+91 98250 12345'),
  ('a0000000-0000-0000-0000-000000000002', 'officer.jamnagar@narmada.gujarat.gov.in', '$2b$10$O00xpLcqhG5/SED6yHyKb.u4W3l.yFjZ4qNq048NRcs4hpgNg9zke', 'Er. D. M. Solanki', 'OFFICER', 'Deputy Executive Engineer (QC)', '+91 94260 67890'),
  ('a0000000-0000-0000-0000-000000000003', 'officer2.jamnagar@narmada.gujarat.gov.in', '$2b$10$O00xpLcqhG5/SED6yHyKb.u4W3l.yFjZ4qNq048NRcs4hpgNg9zke', 'Er. A. B. Mehta', 'OFFICER', 'Assistant Engineer (QC)', '+91 98795 43210'),
  ('a0000000-0000-0000-0000-000000000004', 'viewer.jamnagar@narmada.gujarat.gov.in', '$2b$10$O00xpLcqhG5/SED6yHyKb.u4W3l.yFjZ4qNq048NRcs4hpgNg9zke', 'Shri V. S. Jadejha', 'VIEWER', 'Technical Auditor', '+91 99090 11223');

-- ------------------------------------------------------------
-- 2. CHECKLIST TEMPLATES (per Structure Type)
-- ------------------------------------------------------------
-- DAM
INSERT INTO checklist_templates (structure_type, item_name, item_description, sort_order) VALUES
  ('DAM', 'Foundation Condition & Preparation', 'Check rock/soil foundation surface clean, sound, free from debris and water before concrete placement', 1),
  ('DAM', 'Concrete Condition & Strength', 'Inspect concrete placement, compaction, honeycombing, curing, surface finish and compressive strength', 2),
  ('DAM', 'Masonry Condition & Mortar Joints', 'Check stone quality, mortar mix proportion, joint thickness, pointing, and bond integrity', 3),
  ('DAM', 'Spillway & Crest Condition', 'Inspect spillway glacis, profile accuracy, gate piers, energy dissipation blocks, and crest concrete', 4),
  ('DAM', 'Apron & Stilling Basin Condition', 'Verify launch apron dimensions, concrete block integrity, erosion protection, and drainage holes', 5),
  ('DAM', 'Seepage & Drainage Gallery Monitoring', 'Measure seepage discharge rate, inspect gallery drainage holes, piezometer readings, and calcification', 6),
  ('DAM', 'Cracks & Structural Defects Inspection', 'Inspect upstream face, crest, downstream glacis and abutments for hairline or structural cracks', 7),
  ('DAM', 'Downstream Scouring & Erosion', 'Check riverbed downstream of apron for scouring depth, bank erosion, and rip-rap displacement', 8),
  ('DAM', 'Overall Structural Stability', 'Assess overall alignment, joint movements, expansion joint sealants, and abutment stability', 9);

-- CANAL
INSERT INTO checklist_templates (structure_type, item_name, item_description, sort_order) VALUES
  ('CANAL', 'Canal Section Dimensions & Profile', 'Check bed width, side slope (1.5:1 / 2:1), embankment height, and berm width against approved design', 1),
  ('CANAL', 'Bed & Bank Levels (RL)', 'Verify reduced levels (RL) along longitudinal section, bed slope gradient, and freeboard elevation', 2),
  ('CANAL', 'Side Slope Stability & Trimming', 'Check embankment slope compaction, subgrade preparation, trimming accuracy before lining placement', 3),
  ('CANAL', 'Concrete Lining Condition & Finish', 'Inspect CC lining surface finish, smoothness, thickness uniformity, line, grade, and curing', 4),
  ('CANAL', 'Lining Thickness Check', 'Measure cast-in-situ / M15 CC lining thickness at multiple points across bed and slopes', 5),
  ('CANAL', 'Cracks & Spalling in Lining', 'Inspect CC panel lining for thermal cracks, shrinkage cracks, spalling, and subgrade settlement', 6),
  ('CANAL', 'Joint Sealing & Expansion Joints', 'Inspect transverse and longitudinal joint groove width, cleaning, primer application, and polysulfide sealant', 7),
  ('CANAL', 'Under-drainage & Pressure Relief Valves', 'Check porous tile filter backing, weep holes, PRVs operation to prevent uplift pressure on lining', 8),
  ('CANAL', 'Surface Finish & Flow Resistance', 'Verify smooth trowelled surface finish without abrupt steps between adjacent panels', 9);

-- CHECK DAM
INSERT INTO checklist_templates (structure_type, item_name, item_description, sort_order) VALUES
  ('CHECK_DAM', 'Foundation Key & Anchor Condition', 'Check key trench depth into bed rock/hard subgrade, foundation anchorage, and key wall concrete', 1),
  ('CHECK_DAM', 'Weir Body Wall Concrete/Masonry', 'Inspect weir overflow section, top width, upstream slope, downstream glacis, and mortar/concrete quality', 2),
  ('CHECK_DAM', 'Downstream Apron & Basin', 'Check RCC/PCC apron slab thickness, toe wall stability, energy dissipation blocks, and flexible apron', 3),
  ('CHECK_DAM', 'Abutment & Wing Wall Anchoring', 'Inspect left and right wing walls embedment into natural banks, stone pitching, and bank protection', 4),
  ('CHECK_DAM', 'Scouring & Undermining Below Apron', 'Check downstream riverbed for bed erosion depth, toe scouring, and necessity of launching apron', 5),
  ('CHECK_DAM', 'Seepage & Piping Risk', 'Inspect downstream toe for piping action, water emerging beneath apron, or leakage through body wall', 6),
  ('CHECK_DAM', 'Structural Cracks & Body Wall Defects', 'Examine crest and body wall for vertical settlement cracks, shear cracks, or joint separation', 7),
  ('CHECK_DAM', 'Siltation & Sluice Gate Operation', 'Check silt accumulation status behind structure and scour sluice gate operation if provided', 8);

-- BANDHARA
INSERT INTO checklist_templates (structure_type, item_name, item_description, sort_order) VALUES
  ('BANDHARA', 'Foundation Trench & Key Wall', 'Verify foundation excavation depth, key wall concrete, and contact with impervious strata', 1),
  ('BANDHARA', 'Overflow Crest & Glacis Profile', 'Inspect crest level accuracy, concrete surface finish, downstream glacis slope, and energy dissipation', 2),
  ('BANDHARA', 'Flexible Apron & Rip-Rap Protection', 'Check dry stone pitching, wire crates / gabions downstream of solid apron for bank stability', 3),
  ('BANDHARA', 'Concrete / Masonry Quality', 'Inspect CC mix consistency, slump, compaction vibration, joint waterstops, and curing period', 4),
  ('BANDHARA', 'Scouring & Bed Erosion', 'Check downstream bed profile for scour hole depth and wing wall flank protection', 5),
  ('BANDHARA', 'Seepage Control & Cut-off Wall', 'Inspect upstream sheet pile/cut-off wall integrity and downstream drainage relief holes', 6),
  ('BANDHARA', 'Overall Structural Condition', 'Assess structural soundness, alignment, joint movements, and embankment bund junction', 7);

-- CAUSEWAY
INSERT INTO checklist_templates (structure_type, item_name, item_description, sort_order) VALUES
  ('CAUSEWAY', 'Deck Slab Condition & Surface', 'Inspect RCC top deck slab, concrete grade (M25/M30), reinforcement cover, surface wear, and cracks', 1),
  ('CAUSEWAY', 'Vented Pipe Culvert Openings', 'Inspect NP3/NP4 RCC pipes/vent openings for silt blockage, structural cracks, joint displacement', 2),
  ('CAUSEWAY', 'Approach Road & Ramp Alignment', 'Check concrete approach slab grade, transition slope, embankment stability, and erosion', 3),
  ('CAUSEWAY', 'Concrete Quality & Compaction', 'Inspect pier/abutment concrete, honeycombing, spalling, cover block placement, and curing', 4),
  ('CAUSEWAY', 'Downstream Scouring & Bed Protection', 'Examine aprons downstream of vent pipes, erosion of riverbed, and toe wall safety', 5),
  ('CAUSEWAY', 'Parapet & Guide Post Condition', 'Inspect RCC guide posts, crash barriers, reflector markers, and height warning gauges', 6),
  ('CAUSEWAY', 'Structural Cracks & Settlement', 'Inspect piers, headwalls, and deck for differential settlement or structural cracking', 7);

-- TIDAL REGULATOR
INSERT INTO checklist_templates (structure_type, item_name, item_description, sort_order) VALUES
  ('TIDAL_REGULATOR', 'Gate Steel Condition & Corrosion', 'Inspect structural steel gates, skin plate thickness, stiffeners, corrosion rating, and protective coating', 1),
  ('TIDAL_REGULATOR', 'Gate Operation & Hoisting Mechanism', 'Test electric/manual winch hoist, cable wire rope condition, counterweights, and smooth travel', 2),
  ('TIDAL_REGULATOR', 'Rubber Seal & Leakage Condition', 'Inspect musical note/P-type rubber seals along bottom and sides for tightness and water leakage', 3),
  ('TIDAL_REGULATOR', 'Structure Concrete & Marine Exposure', 'Inspect RCC piers, breast walls, abutments for sulfate/chloride attack, rebar corrosion, and spalling', 4),
  ('TIDAL_REGULATOR', 'Scour Protection & Stilling Basin', 'Verify downstream apron condition under tidal impact, rip-rap protection, and bed scouring', 5),
  ('TIDAL_REGULATOR', 'Guide Groove & Roller Track Integrity', 'Inspect stainless steel gate guide tracks, side rollers, seal seats, and debris clearing', 6);

-- CANAL CROSS DRAINAGE
INSERT INTO checklist_templates (structure_type, item_name, item_description, sort_order) VALUES
  ('CANAL_CROSS_DRAINAGE', 'Structure Hydraulic Capacity & Alignment', 'Verify inlet/outlet barrel alignment, clear waterway area, head loss, and afflux level', 1),
  ('CANAL_CROSS_DRAINAGE', 'Barrel Concrete & Arch/Slab Condition', 'Inspect interior culvert barrel / aqueduct RCC trough concrete, cracks, honeycombing, and leakage', 2),
  ('CANAL_CROSS_DRAINAGE', 'Levels & Transition Joints', 'Check bed levels of canal trough and natural stream bed, expansion joints, and waterstops', 3),
  ('CANAL_CROSS_DRAINAGE', 'Inlet & Outlet Wing Walls / Apron', 'Examine upstream/downstream flared wing walls, curtain wall depth, and bed pitching', 4),
  ('CANAL_CROSS_DRAINAGE', 'Seepage Along Barrel Contact', 'Check for piping/seepage along exterior of RCC barrel through embankment earthwork', 5),
  ('CANAL_CROSS_DRAINAGE', 'Scouring & Siltation Status', 'Check stream bed scouring downstream of outlet apron and sediment accumulation in barrels', 6);

-- SALINITY CONTROL
INSERT INTO checklist_templates (structure_type, item_name, item_description, sort_order) VALUES
  ('SALINITY_CONTROL', 'Earthen Bund / Dyke Cross-Section', 'Check top width, side slopes (3:1 / 2.5:1), freeboard, core trench depth, and compaction density', 1),
  ('SALINITY_CONTROL', 'Rip-Rap & Armouring Pitching', 'Inspect sea-side slope stone pitching / CC block revetment against wave action and erosion', 2),
  ('SALINITY_CONTROL', 'Outfall Sluice / Flap Gate Operation', 'Inspect automatic tidal flap gates, non-return valves, hinge pin corrosion, and sea water intrusion', 3),
  ('SALINITY_CONTROL', 'Seepage & Salt Water Infiltration', 'Monitor landside toe drain discharge, salinity levels (EC/TDS), and piping evidence', 4),
  ('SALINITY_CONTROL', 'Structure Concrete & Reinforcement', 'Inspect concrete structures exposed to high salinity for rebar corrosion, cracking, and scaling', 5);

-- ------------------------------------------------------------
-- 3. SITES (PERMANENT SITE RECORDS)
-- 5 Dams, 5 Canals, 4 Check Dams, 3 Bandharas, 3 Causeways, 2 Tidal Regulators, 3 Canal Cross Drainage, 2 Salinity Control
-- All located in Jamnagar District, Gujarat
-- ------------------------------------------------------------
INSERT INTO sites (id, site_code, site_name, structure_type, description, village, taluka, district, latitude, longitude, address, status, first_inspection_date, last_inspection_date, created_by) VALUES
  -- 5 DAMS
  ('b0000000-0000-0000-0000-000000000001', 'JAM-DAM-001', 'Und-1 Masonry & Earth Dam', 'DAM', 'Major storage masonry gravity and earthen dam across Und River for irrigation and drinking water supply.', 'Jodiya', 'Jodiya', 'Jamnagar', 22.68450000, 70.32100000, 'Und-1 Dam Site, Village Jodiya, Taluka Jodiya, Dist. Jamnagar', 'ACTIVE', '2026-01-10', '2026-09-28', 'a0000000-0000-0000-0000-000000000002'),
  ('b0000000-0000-0000-0000-000000000002', 'JAM-DAM-002', 'Aji-4 Storage Dam Structure', 'DAM', 'Composite masonry spillway and earthen dam supplying water to northern Jamnagar agricultural zone.', 'Mota Thavaria', 'Jamnagar', 'Jamnagar', 22.52120000, 70.18500000, 'Aji-4 Dam Site, Mota Thavaria, Taluka Jamnagar, Dist. Jamnagar', 'ACTIVE', '2026-01-15', '2026-09-25', 'a0000000-0000-0000-0000-000000000002'),
  ('b0000000-0000-0000-0000-000000000003', 'JAM-DAM-003', 'Ruparel Medium Irrigation Dam', 'DAM', 'Medium storage dam with gated spillway across Ruparel River for command area irrigation.', 'Lalpur', 'Lalpur', 'Jamnagar', 22.31200000, 69.95400000, 'Ruparel Dam Site, Village Lalpur, Dist. Jamnagar', 'UNDER_OBSERVATION', '2026-02-01', '2026-09-20', 'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000004', 'JAM-DAM-004', 'Sason Reservoir Headworks Dam', 'DAM', 'Masonry weir and storage reservoir headworks supplying water to Kalavad branch canal system.', 'Sason', 'Kalavad', 'Jamnagar', 22.25400000, 70.38100000, 'Sason Dam Site, Village Sason, Taluka Kalavad, Dist. Jamnagar', 'ACTIVE', '2026-02-10', '2026-09-18', 'a0000000-0000-0000-0000-000000000002'),
  ('b0000000-0000-0000-0000-000000000005', 'JAM-DAM-005', 'Fulzar-2 Irrigation Storage Dam', 'DAM', 'Storage dam structure with ungated masonry spillway apron and right bank canal regulator.', 'Ravalsar', 'Jamjodhpur', 'Jamnagar', 21.98400000, 69.87100000, 'Fulzar-2 Dam Site, Village Ravalsar, Taluka Jamjodhpur, Dist. Jamnagar', 'ACTIVE', '2026-02-15', '2026-09-15', 'a0000000-0000-0000-0000-000000000003'),

  -- 5 CANALS
  ('b0000000-0000-0000-0000-000000000006', 'JAM-CAN-001', 'Und Main Branch Canal (Ch 0 to 18 km)', 'CANAL', 'M15 CC lined main branch canal supplying irrigation water from Und-1 Dam headworks.', 'Jodiya', 'Jodiya', 'Jamnagar', 22.65000000, 70.28000000, 'Und Main Canal Ch 0.00 to 18.00 km, Jodiya, Dist. Jamnagar', 'ACTIVE', '2026-01-12', '2026-09-28', 'a0000000-0000-0000-0000-000000000002'),
  ('b0000000-0000-0000-0000-000000000007', 'JAM-CAN-002', 'Kalavad Distributary Lined Canal', 'CANAL', 'Concrete lined distributary canal feeding agricultural fields in Kalavad taluka.', 'Mota Vadala', 'Kalavad', 'Jamnagar', 22.28900000, 70.35100000, 'Kalavad Distributary Ch 0.00 to 12.50 km, Mota Vadala, Kalavad', 'ACTIVE', '2026-01-20', '2026-09-22', 'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000008', 'JAM-CAN-003', 'Lalpur Branch Canal Network', 'CANAL', 'Trapezoidal concrete lined canal with bed width 3.5m and side slopes 1.5:1.', 'Lalpur', 'Lalpur', 'Jamnagar', 22.32500000, 69.98100000, 'Lalpur Branch Canal Ch 5.00 to 15.00 km, Lalpur, Dist. Jamnagar', 'UNDER_OBSERVATION', '2026-02-05', '2026-09-19', 'a0000000-0000-0000-0000-000000000002'),
  ('b0000000-0000-0000-0000-000000000009', 'JAM-CAN-004', 'Dhrol Sub-Branch Lined Canal', 'CANAL', 'M20 grade concrete panel lining work along Dhrol branch canal system.', 'Dhrol', 'Dhrol', 'Jamnagar', 22.56200000, 70.41200000, 'Dhrol Sub-Branch Canal Ch 0.00 to 9.20 km, Dhrol, Dist. Jamnagar', 'ACTIVE', '2026-02-18', '2026-09-14', 'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000010', 'JAM-CAN-005', 'Jamjodhpur Feed Canal Section', 'CANAL', 'Feeder canal conveying water from Fulzar reservoir to command area distribution channels.', 'Jamjodhpur', 'Jamjodhpur', 'Jamnagar', 22.01200000, 69.89200000, 'Jamjodhpur Feeder Canal Ch 0.00 to 14.00 km, Jamjodhpur', 'ACTIVE', '2026-03-01', '2026-09-10', 'a0000000-0000-0000-0000-000000000002'),

  -- 4 CHECK DAMS (including XYZ Check Dam for testing requirement!)
  ('b0000000-0000-0000-0000-000000000011', 'JAM-CKD-001', 'XYZ Check Dam', 'CHECK_DAM', 'RCC weir check dam across local stream for groundwater recharge and minor irrigation storage.', 'Vanthali', 'Jamnagar', 'Jamnagar', 22.45100000, 70.12400000, 'XYZ Check Dam Site, Village Vanthali, Taluka Jamnagar, Dist. Jamnagar', 'ACTIVE', '2026-01-12', '2026-09-28', 'a0000000-0000-0000-0000-000000000002'),
  ('b0000000-0000-0000-0000-000000000012', 'JAM-CKD-002', 'Dhrol Riverbed Recharge Check Dam', 'CHECK_DAM', 'PCC body wall check dam with launched stone apron across Dhrol seasonal river.', 'Dhrol', 'Dhrol', 'Jamnagar', 22.58100000, 70.42800000, 'Dhrol Recharge Check Dam, Village Dhrol, Dist. Jamnagar', 'ACTIVE', '2026-01-25', '2026-09-21', 'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000013', 'JAM-CKD-003', 'Khatia Stream Check Dam', 'CHECK_DAM', 'Masonry crest check dam structure with RCC downstream apron and wing walls.', 'Khatia', 'Jodiya', 'Jamnagar', 22.62100000, 70.29100000, 'Khatia Check Dam, Village Khatia, Taluka Jodiya, Dist. Jamnagar', 'ACTIVE', '2026-02-08', '2026-09-17', 'a0000000-0000-0000-0000-000000000002'),
  ('b0000000-0000-0000-0000-000000000014', 'JAM-CKD-004', 'Nava Gam Groundwater Check Dam', 'CHECK_DAM', 'Concrete overflow check dam built to arrest soil erosion and raise groundwater table in farm wells.', 'Nava Gam', 'Kalavad', 'Jamnagar', 22.21500000, 70.31200000, 'Nava Gam Check Dam Site, Taluka Kalavad, Dist. Jamnagar', 'ACTIVE', '2026-02-20', '2026-09-11', 'a0000000-0000-0000-0000-000000000003'),

  -- 3 BANDHARAS
  ('b0000000-0000-0000-0000-000000000015', 'JAM-BND-001', 'Bhadra Tidal Storage Bandhara', 'BANDHARA', 'Masonry weir bandhara designed to store fresh river water upstream while blocking saltwater ingress.', 'Bhadra', 'Jodiya', 'Jamnagar', 22.71200000, 70.21500000, 'Bhadra Bandhara Site, Village Bhadra, Taluka Jodiya, Dist. Jamnagar', 'ACTIVE', '2026-01-18', '2026-09-24', 'a0000000-0000-0000-0000-000000000002'),
  ('b0000000-0000-0000-0000-000000000016', 'JAM-BND-002', 'Modpar Surface Storage Bandhara', 'BANDHARA', 'Concrete body wall overflow bandhara with flexible stone apron for regional agricultural storage.', 'Modpar', 'Lalpur', 'Jamnagar', 22.28900000, 69.91200000, 'Modpar Bandhara, Village Modpar, Taluka Lalpur, Dist. Jamnagar', 'ACTIVE', '2026-02-12', '2026-09-16', 'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000017', 'JAM-BND-003', 'Gop River Storage Bandhara', 'BANDHARA', 'Weir bandhara with wing walls and energy dissipating apron across Gop rivulet.', 'Gop', 'Jamjodhpur', 'Jamnagar', 21.95100000, 69.84500000, 'Gop Bandhara Site, Village Gop, Taluka Jamjodhpur, Dist. Jamnagar', 'ACTIVE', '2026-03-05', '2026-09-08', 'a0000000-0000-0000-0000-000000000002'),

  -- 3 CAUSEWAYS
  ('b0000000-0000-0000-0000-000000000018', 'JAM-CSW-001', 'Jodiya Vented Pipe Causeway', 'CAUSEWAY', 'RCC vented pipe causeway structure with 8 openings of 1200mm NP4 pipes allowing stream passage.', 'Jodiya', 'Jodiya', 'Jamnagar', 22.69500000, 70.30100000, 'Jodiya Vented Causeway, Village Jodiya, Dist. Jamnagar', 'ACTIVE', '2026-01-22', '2026-09-23', 'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000019', 'JAM-CSW-002', 'Lalpur Stream High Level Causeway', 'CAUSEWAY', 'RCC deck slab causeway with approach ramps and concrete crash barriers across local stream.', 'Lalpur', 'Lalpur', 'Jamnagar', 22.34100000, 69.96500000, 'Lalpur High Level Causeway, Village Lalpur, Dist. Jamnagar', 'ACTIVE', '2026-02-14', '2026-09-12', 'a0000000-0000-0000-0000-000000000002'),
  ('b0000000-0000-0000-0000-000000000020', 'JAM-CSW-003', 'Mota Vadala Submersible Causeway', 'CAUSEWAY', 'Submersible RCC deck causeway providing rural access across seasonal river course.', 'Mota Vadala', 'Kalavad', 'Jamnagar', 22.27100000, 70.38500000, 'Mota Vadala Causeway Site, Taluka Kalavad, Dist. Jamnagar', 'ACTIVE', '2026-03-02', '2026-09-05', 'a0000000-0000-0000-0000-000000000003'),

  -- 2 TIDAL REGULATORS
  ('b0000000-0000-0000-0000-000000000021', 'JAM-TID-001', 'Jodiya Coastal Tidal Regulator Gate', 'TIDAL_REGULATOR', 'Multi-vent gated tidal regulator with stainless steel roller tracks and electric winch hoists.', 'Jodiya Coastal', 'Jodiya', 'Jamnagar', 22.72500000, 70.28500000, 'Jodiya Coastal Tidal Regulator, Jodiya Coast, Dist. Jamnagar', 'ACTIVE', '2026-01-14', '2026-09-27', 'a0000000-0000-0000-0000-000000000002'),
  ('b0000000-0000-0000-0000-000000000022', 'JAM-TID-002', 'Sachana Tidal Prevention Regulator', 'TIDAL_REGULATOR', 'Automated tidal regulator structure preventing seawater backflow into agricultural estuaries.', 'Sachana', 'Jamnagar', 'Jamnagar', 22.58500000, 70.12000000, 'Sachana Tidal Gate Structure, Village Sachana, Dist. Jamnagar', 'ACTIVE', '2026-02-16', '2026-09-13', 'a0000000-0000-0000-0000-000000000003'),

  -- 3 CANAL CROSS DRAINAGE WORKS
  ('b0000000-0000-0000-0000-000000000023', 'JAM-CCD-001', 'Und Main Canal Aqueduct at Ch 4.2 km', 'CANAL_CROSS_DRAINAGE', 'RCC aqueduct structure conveying main canal discharge safely over natural river stream.', 'Jodiya', 'Jodiya', 'Jamnagar', 22.66200000, 70.29500000, 'Und Main Canal Aqueduct Ch 4.20 km, Jodiya, Dist. Jamnagar', 'ACTIVE', '2026-01-28', '2026-09-26', 'a0000000-0000-0000-0000-000000000002'),
  ('b0000000-0000-0000-0000-000000000024', 'JAM-CCD-002', 'Kalavad Canal Superpassage Structure', 'CANAL_CROSS_DRAINAGE', 'RCC superpassage carrying natural storm water stream over Kalavad distributary canal.', 'Kalavad', 'Kalavad', 'Jamnagar', 22.29800000, 70.36200000, 'Kalavad Superpassage Ch 8.50 km, Kalavad, Dist. Jamnagar', 'ACTIVE', '2026-02-22', '2026-09-09', 'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000025', 'JAM-CCD-003', 'Lalpur Syphon Aqueduct Structure', 'CANAL_CROSS_DRAINAGE', 'Multi-barrel RCC twin pipe syphon aqueduct under canal embankment bed.', 'Lalpur', 'Lalpur', 'Jamnagar', 22.33200000, 69.97200000, 'Lalpur Syphon Aqueduct Ch 11.20 km, Lalpur, Dist. Jamnagar', 'ACTIVE', '2026-03-08', '2026-09-07', 'a0000000-0000-0000-0000-000000000002'),

  -- 2 SALINITY CONTROL WORKS
  ('b0000000-0000-0000-0000-000000000026', 'JAM-SAL-001', 'Jodiya Coastal Earthen Protection Bund', 'SALINITY_CONTROL', 'Coastal protection earthen dyke with CC block pitching to prevent Gulf of Kutch salinity ingress.', 'Jodiya Coast', 'Jodiya', 'Jamnagar', 22.73500000, 70.26500000, 'Jodiya Coastal Protection Dyke, Jodiya Coastal Zone, Dist. Jamnagar', 'ACTIVE', '2026-01-30', '2026-09-27', 'a0000000-0000-0000-0000-000000000002'),
  ('b0000000-0000-0000-0000-000000000027', 'JAM-SAL-002', 'Bhadra Salinity Outfall Structure', 'SALINITY_CONTROL', 'Outfall sluice with non-return flap valves preventing tidal saline water entry during high tides.', 'Bhadra Coast', 'Jodiya', 'Jamnagar', 22.74200000, 70.20100000, 'Bhadra Coastal Salinity Outfall Sluice, Jodiya, Dist. Jamnagar', 'ACTIVE', '2026-02-25', '2026-09-06', 'a0000000-0000-0000-0000-000000000003');

-- ------------------------------------------------------------
-- 4. SITE VISITS (Multi-visit history for sites!)
-- Special focus on XYZ Check Dam ('b0000000-0000-0000-0000-000000000011') with 14 visits!
-- ------------------------------------------------------------

-- XYZ Check Dam Visits (14 Visits from Jan 2026 to Sept 2026)
INSERT INTO site_visits (id, site_id, visit_number, visit_date, visit_time, officer_id, purpose, work_stage, general_observation, quality_observation, recommendations, next_inspection_date, status) VALUES
  ('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000011', 1, '2026-01-12', '10:30:00', 'a0000000-0000-0000-0000-000000000002', 'Initial Site Layout & Subgrade Inspection', 'Excavation & Subgrade', 'Foundation trench excavated down to hard weathered rock layer. Layout verified as per approved drawing.', 'Subgrade compaction satisfactory. Foundation clean and dry ready for PCC levelling course.', 'Proceed with M15 PCC levelling coat placement after wet cleaning.', '2026-01-25', 'COMPLETED'),
  ('c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000011', 2, '2026-01-25', '11:15:00', 'a0000000-0000-0000-0000-000000000002', 'PCC Levelling Course & Rebar Verification', 'Foundation PCC', 'M15 PCC levelling course laid (150mm thick). Reinforcement steel binding work in progress.', 'Steel rebar diameter (16mm & 12mm Fe500D) verified. Cover block spacing of 50mm maintained.', 'Ensure proper mechanical vibration during body wall concrete pouring.', '2026-02-15', 'COMPLETED'),
  ('c0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000011', 3, '2026-02-15', '09:45:00', 'a0000000-0000-0000-0000-000000000002', 'Body Wall Concreting & Quality Checking', 'Body Wall RCC Pouring', 'Body wall Lift-1 concrete (M25 grade) being placed. Water-cement ratio controlled at 0.45.', 'Slump test recorded at 85mm. 6 concrete cube samples collected for 7-day and 28-day compression testing.', 'Apply hessian cloth water curing continuously for 14 days minimum.', '2026-03-01', 'COMPLETED'),
  ('c0000000-0000-0000-0000-000000000004', 'b0000000-0000-0000-0000-000000000011', 4, '2026-03-10', '14:00:00', 'a0000000-0000-0000-0000-000000000002', 'Crest Section & Apron Slab Inspection', 'Apron & Crest Concreting', 'Weir crest profile formed. Downstream RCC apron slab (300mm thick) concreting completed.', 'Surface trowel finish smooth. Edge formwork alignment checked. Minor surface hair crack noted.', 'Provide contraction joint cutting within 24 hours to prevent thermal cracking.', '2026-03-25', 'COMPLETED'),
  ('c0000000-0000-0000-0000-000000000005', 'b0000000-0000-0000-0000-000000000011', 5, '2026-04-05', '10:00:00', 'a0000000-0000-0000-0000-000000000003', 'Wing Wall Construction & Backfilling', 'Wing Walls & Retaining Structure', 'Left and right wing walls RCC work completed up to top level (+24.50m RL). Backfill compaction ongoing.', 'Good density achieved in backfill layers using plate compactor.', 'Ensure weep holes in wing walls are fitted with non-woven geotextile filter backing.', '2026-04-20', 'COMPLETED'),
  ('c0000000-0000-0000-0000-000000000006', 'b0000000-0000-0000-0000-000000000011', 6, '2026-05-02', '11:30:00', 'a0000000-0000-0000-0000-000000000002', 'Pre-Monsoon Quality Check & Energy Dissipation', 'Finishing & Pre-Monsoon', 'Pre-monsoon inspection carried out. Energy dissipation blocks on downstream apron inspected.', 'Crest level verified as uniform (+25.00m RL). Minor honeycombing on left abutment patched.', 'Clear downstream riverbed of construction debris and formwork timber.', '2026-05-20', 'COMPLETED'),
  ('c0000000-0000-0000-0000-000000000007', 'b0000000-0000-0000-0000-000000000011', 7, '2026-06-10', '15:15:00', 'a0000000-0000-0000-0000-000000000003', 'Joint Sealing & Flexible Rip-Rap Check', 'Joints & Rip-Rap', 'Expansion joint sealant applied. Dry stone launching apron placed downstream of rigid apron.', 'Stone pitching size (min 40kg weight) verified. Launching apron width 4.5m compliant with design.', 'Monitor performance during initial runoff flows.', '2026-07-05', 'COMPLETED'),
  ('c0000000-0000-0000-0000-000000000008', 'b0000000-0000-0000-0000-000000000011', 8, '2026-07-15', '09:30:00', 'a0000000-0000-0000-0000-000000000002', 'First Overflow & Water Retention Observation', 'Monsoon Overflow Stage', 'Check dam overflowing at 0.4m depth over crest following heavy rainfall. Water storage full.', 'Structure handling flow safely. No vibration or adverse displacement observed.', 'Inspect downstream apron after flow recedes.', '2026-08-01', 'COMPLETED'),
  ('c0000000-0000-0000-0000-000000000009', 'b0000000-0000-0000-0000-000000000011', 9, '2026-08-05', '10:45:00', 'a0000000-0000-0000-0000-000000000003', 'Mid-Monsoon Structural Inspection', 'Monsoon Active Overflow', 'Water level 0.15m over crest. Downstream apron under water submergence.', 'Minor seepage observed near right wing wall junction.', 'Note seepage point for detailed inspection post-monsoon.', '2026-08-25', 'COMPLETED'),
  ('c0000000-0000-0000-0000-000000000011', 'b0000000-0000-0000-0000-000000000011', 10, '2026-08-25', '11:00:00', 'a0000000-0000-0000-0000-000000000002', 'Post-Heavy Rain Damage & Defect Inspection', 'Monsoon Flow Receding', 'Detailed inspection conducted after peak flood receded. Crest and wing walls intact.', 'Defect identified: 1.8m vertical crack observed in downstream apron concrete slab. Minor scouring at toe.', 'Issue logged (ISS-2608-0011). Immediate epoxy resin injection & concrete apron rectification required.', '2026-09-10', 'REQUIRES_REINSPECTION'),
  ('c0000000-0000-0000-0000-000000000012', 'b0000000-0000-0000-0000-000000000011', 11, '2026-09-10', '14:30:00', 'a0000000-0000-0000-0000-000000000002', 'Rectification Work Verification Visit', 'Rectification Underway', 'Contractor executing epoxy resin pressure injection in downstream apron crack and laying M25 concrete patch.', 'V-groove cut along crack, nipples fixed, and high-strength polymer epoxy injected. Patch curing active.', 'Allow 7 days curing before conducting formal re-inspection.', '2026-09-18', 'COMPLETED'),
  ('c0000000-0000-0000-0000-000000000013', 'b0000000-0000-0000-0000-000000000011', 12, '2026-09-18', '10:15:00', 'a0000000-0000-0000-0000-000000000002', 'Formal Re-inspection & Issue Verification', 'Post-Rectification Re-inspection', 'Re-inspection of defect area on downstream apron carried out post-curing.', 'Epoxy bond sound. Non-destructive hammer test showed uniform concrete strength (31.5 N/mm²). No further cracking.', 'Issue ISS-2608-0011 verified as fully resolved and closed.', '2026-09-25', 'COMPLETED'),
  ('c0000000-0000-0000-0000-000000000014', 'b0000000-0000-0000-0000-000000000011', 13, '2026-09-25', '11:00:00', 'a0000000-0000-0000-0000-000000000002', 'Comprehensive Post-Monsoon Quality Audit', 'Post-Monsoon Quality Review', 'Full structural audit of XYZ Check Dam. Crest, weir wall, body concrete, wing walls, and aprons checked.', 'All structural parameters satisfactory. Water storage level 1.8m maintained for village recharge.', 'Structure certified in sound working condition.', '2026-10-15', 'COMPLETED'),
  ('c0000000-0000-0000-0000-000000000015', 'b0000000-0000-0000-0000-000000000011', 14, '2026-09-28', '12:00:00', 'a0000000-0000-0000-0000-000000000002', 'Final Routine Inspection #14', 'Routine Monitoring', 'Routine visit to record final post-monsoon water storage level and check surrounding embankment pitching.', 'No defects observed. Storage full and benefitting local farm tube wells.', 'Schedule next routine monitoring in November 2026.', '2026-11-15', 'COMPLETED');

-- Visits for other sites
INSERT INTO site_visits (id, site_id, visit_number, visit_date, visit_time, officer_id, purpose, work_stage, general_observation, quality_observation, recommendations, status) VALUES
  ('c0000000-0000-0000-0000-000000000020', 'b0000000-0000-0000-0000-000000000001', 1, '2026-01-10', '10:00:00', 'a0000000-0000-0000-0000-000000000002', 'Und-1 Dam Spillway Pier Inspection', 'Spillway Maintenance', 'Masonry piers and glacis profile inspected.', 'Masonry joints pointing clean. No structural displacement observed.', 'Re-pointing of left pier base recommended.', 'COMPLETED'),
  ('c0000000-0000-0000-0000-000000000021', 'b0000000-0000-0000-0000-000000000001', 2, '2026-09-28', '14:30:00', 'a0000000-0000-0000-0000-000000000002', 'Post-Monsoon Storage & Gallery Monitoring', 'Post-Monsoon Audit', 'Gallery seepage measured at 4.2 L/min.', 'Piezometer levels within normal operating limits.', 'Maintain monthly gallery log.', 'COMPLETED'),
  ('c0000000-0000-0000-0000-000000000022', 'b0000000-0000-0000-0000-000000000006', 1, '2026-01-12', '11:00:00', 'a0000000-0000-0000-0000-000000000002', 'Und Canal Lining Thickness & Profile Check', 'Concrete Lining Construction', 'CC lining work in progress between Ch 2.4 km and Ch 3.8 km.', 'Lining thickness averaging 100mm. Smooth surface finish achieved.', 'Ensure joint groove cutting is done promptly.', 'COMPLETED'),
  ('c0000000-0000-0000-0000-000000000023', 'b0000000-0000-0000-0000-000000000006', 2, '2026-09-28', '10:00:00', 'a0000000-0000-0000-0000-000000000002', 'Full Flow Canal Inspection', 'Flow Operation', 'Canal carrying 180 cusecs discharge smoothly.', 'No lining lifting or subgrade displacement noted.', 'Keep weed clearing active along berms.', 'COMPLETED');

-- ------------------------------------------------------------
-- 5. INSPECTION CHECKLIST RESULTS (For Visits)
-- ------------------------------------------------------------
INSERT INTO inspection_checklists (visit_id, site_id, item_name, result, remarks, reference_value, observed_value) VALUES
  -- For XYZ Check Dam Visit #3
  ('c0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000011', 'Foundation Key & Anchor Condition', 'PASS', 'Anchored 1.2m into sound trap rock.', '1.0 m', '1.2 m'),
  ('c0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000011', 'Weir Body Wall Concrete/Masonry', 'PASS', 'M25 grade concrete slump 85mm sound.', '25 N/mm²', '28.2 N/mm²'),
  ('c0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000011', 'Downstream Apron & Basin', 'PASS', 'PCC apron thickness 300mm verified.', '300 mm', '305 mm'),
  ('c0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000011', 'Abutment & Wing Wall Anchoring', 'PASS', 'Wing wall embedded into natural bank.', '2.0 m', '2.1 m'),

  -- For XYZ Check Dam Visit #10 (Defect visit)
  ('c0000000-0000-0000-0000-000000000011', 'b0000000-0000-0000-0000-000000000011', 'Foundation Key & Anchor Condition', 'PASS', 'No movement or displacement.', '1.0 m', '1.0 m'),
  ('c0000000-0000-0000-0000-000000000011', 'b0000000-0000-0000-0000-000000000011', 'Weir Body Wall Concrete/Masonry', 'PASS', 'Crest intact and undamaged.', 'RL 25.0m', 'RL 25.0m'),
  ('c0000000-0000-0000-0000-000000000011', 'b0000000-0000-0000-0000-000000000011', 'Downstream Apron & Basin', 'FAIL', '1.8m vertical crack observed in apron slab.', '0 mm crack', '1.8m crack / 3mm width'),
  ('c0000000-0000-0000-0000-000000000011', 'b0000000-0000-0000-0000-000000000011', 'Scouring & Undermining Below Apron', 'OBSERVATION', 'Minor scour hole 0.3m depth at toe.', '0.0 m', '0.3 m scour'),

  -- For XYZ Check Dam Visit #12 (Re-inspection Visit)
  ('c0000000-0000-0000-0000-000000000013', 'b0000000-0000-0000-0000-000000000011', 'Downstream Apron & Basin', 'PASS', 'Crack repaired with polymer epoxy pressure grout and M25 patch.', '0 mm crack', '0 mm (sealed)');

-- ------------------------------------------------------------
-- 6. INSPECTION OBSERVATIONS
-- ------------------------------------------------------------
INSERT INTO inspection_observations (visit_id, site_id, observation_type, observation, location_or_chainage, severity) VALUES
  ('c0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000011', 'QUALITY', 'Concrete slump tested at 85mm. Compaction achieved using 60mm needle vibrator. Surface clean.', 'Body Wall Ch 0+012m', 'LOW'),
  ('c0000000-0000-0000-0000-000000000011', 'b0000000-0000-0000-0000-000000000011', 'DEFECT', 'Downstream apron concrete slab exhibited a 1.8m long longitudinal crack of width 3mm near Ch 0+015m following high velocity overflow spill.', 'Downstream Apron Ch 0+015m', 'HIGH'),
  ('c0000000-0000-0000-0000-000000000013', 'b0000000-0000-0000-0000-000000000011', 'RECTIFICATION', 'Crack fully sealed using low viscosity polymer epoxy injection under 4 bar pressure. Surface ground smooth and cured for 7 days. Rebound hammer reading 31.5 N/mm².', 'Downstream Apron Ch 0+015m', 'LOW'),
  ('c0000000-0000-0000-0000-000000000015', 'b0000000-0000-0000-0000-000000000011', 'GENERAL', 'Post-monsoon water storage full up to crest RL +25.00m. Surrounding village tube wells showing 3.2m water level rise.', 'Full Storage Basin', 'LOW');

-- ------------------------------------------------------------
-- 7. MEASUREMENTS
-- ------------------------------------------------------------
INSERT INTO measurements (site_id, visit_id, parameter, location_or_chainage, reference_value, observed_value, unit, remarks) VALUES
  -- XYZ Check Dam
  ('b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000003', 'Apron Slab Thickness', 'Downstream Apron Ch 0+010m', 300.00, 305.00, 'mm', 'Exceeds minimum specified design thickness.'),
  ('b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000004', 'Weir Crest Level (RL)', 'Crest Centre Ch 0+020m', 25.00, 25.02, 'm', 'Crest RL within allowable tolerance of ±5mm.'),
  ('b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000011', 'Apron Crack Width', 'Downstream Apron Ch 0+015m', 0.00, 3.20, 'mm', 'Defect identified during post-flood inspection.'),
  ('b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000011', 'Post-Repair Apron Crack Width', 'Downstream Apron Ch 0+015m', 0.00, 0.00, 'mm', 'Crack completely injected and sealed.'),
  ('b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000015', 'Water Storage Height Above Bed', 'Upstream Weir Body', 2.50, 2.50, 'm', 'Full reservoir capacity storage achieved.'),

  -- Und Main Canal
  ('b0000000-0000-0000-0000-000000000006', 'c0000000-0000-0000-0000-000000000022', 'Concrete Lining Thickness', 'Side Slope Ch 3+200m', 100.00, 98.50, 'mm', 'Satisfactory M15 lining thickness.'),
  ('b0000000-0000-0000-0000-000000000006', 'c0000000-0000-0000-0000-000000000022', 'Canal Bed Width', 'Bed Ch 3+200m', 4.50, 4.52, 'm', 'Bed width verified with auto level.');

-- ------------------------------------------------------------
-- 8. QUALITY TESTS
-- ------------------------------------------------------------
INSERT INTO quality_tests (site_id, visit_id, sample_id, material, test_type, sample_date, test_date, reference_value, actual_result, unit, result, laboratory, remarks) VALUES
  ('b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000003', 'SMP-XYZ-CUB-01', 'M25 Concrete', 'CONCRETE_CUBE', '2026-02-15', '2026-03-15', '25.0 N/mm²', '28.4 N/mm²', 'N/mm²', 'PASS', 'QC Sub-Division Laboratory, Jamnagar', '28-day compressive cube strength test passed.'),
  ('b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000004', 'SMP-XYZ-CUB-02', 'M25 Concrete Apron', 'CONCRETE_CUBE', '2026-03-10', '2026-04-07', '25.0 N/mm²', '27.8 N/mm²', 'N/mm²', 'PASS', 'QC Sub-Division Laboratory, Jamnagar', 'Apron slab concrete 28-day cube strength passed.'),
  ('b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000013', 'SMP-XYZ-EPOXY-01', 'Polymer Epoxy Patch', 'CONCRETE_CUBE', '2026-09-10', '2026-09-17', '30.0 N/mm²', '31.5 N/mm²', 'N/mm²', 'PASS', 'GERI (Gujarat Engineering Research Institute) Lab', 'Non-destructive rebound hammer & core strength test after epoxy injection.'),

  ('b0000000-0000-0000-0000-000000000006', 'c0000000-0000-0000-0000-000000000022', 'SMP-CAN-CUB-01', 'M15 Lining Concrete', 'CONCRETE_CUBE', '2026-01-12', '2026-02-09', '15.0 N/mm²', '17.2 N/mm²', 'N/mm²', 'PASS', 'QC Sub-Division Laboratory, Jamnagar', 'Canal lining concrete cube strength satisfactory.');

-- ------------------------------------------------------------
-- 9. SITE PHOTOS METADATA
-- Using high-quality placeholder engineering images/vectors stored cleanly
-- ------------------------------------------------------------
INSERT INTO site_photos (site_id, visit_id, file_url, file_name, category, description, latitude, longitude, captured_at) VALUES
  ('b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000003', '/photos/xyz_checkdam_visit3_bodywall.jpg', 'xyz_checkdam_visit3_bodywall.jpg', 'DURING_WORK', 'Body wall M25 concrete pouring and needle vibration in progress.', 22.45100000, 70.12400000, '2026-02-15 10:15:00'),
  ('b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000003', '/photos/xyz_checkdam_visit3_cubes.jpg', 'xyz_checkdam_visit3_cubes.jpg', 'MEASUREMENT', 'Sampling of 150mm concrete cubes for 7-day and 28-day testing.', 22.45100000, 70.12400000, '2026-02-15 10:45:00'),
  ('b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000003', '/photos/xyz_checkdam_visit3_overall.jpg', 'xyz_checkdam_visit3_overall.jpg', 'STRUCTURE', 'General view of foundation key and body wall reinforcement before pour.', 22.45100000, 70.12400000, '2026-02-15 11:30:00'),
  ('b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000011', '/photos/xyz_checkdam_visit10_crack_before.jpg', 'xyz_checkdam_visit10_crack_before.jpg', 'QUALITY_ISSUE', 'PREVIOUS PHOTO: 1.8m crack observed in downstream apron slab post-monsoon flood.', 22.45100000, 70.12400000, '2026-08-25 11:15:00'),
  ('b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000013', '/photos/xyz_checkdam_visit12_crack_after.jpg', 'xyz_checkdam_visit12_crack_after.jpg', 'COMPLETED_WORK', 'CURRENT PHOTO: Re-inspected downstream apron after polymer epoxy pressure injection & micro-concrete repair.', 22.45100000, 70.12400000, '2026-09-18 10:30:00'),
  ('b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000015', '/photos/xyz_checkdam_visit14_full_storage.jpg', 'xyz_checkdam_visit14_full_storage.jpg', 'STRUCTURE', 'Full water storage upstream of XYZ Check Dam after monsoon.', 22.45100000, 70.12400000, '2026-09-28 12:15:00'),

  ('b0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000020', '/photos/und1_dam_spillway.jpg', 'und1_dam_spillway.jpg', 'STRUCTURE', 'Und-1 Dam spillway piers and masonry crest view.', 22.68450000, 70.32100000, '2026-01-10 10:30:00'),
  ('b0000000-0000-0000-0000-000000000006', 'c0000000-0000-0000-0000-000000000022', '/photos/und_canal_lining.jpg', 'und_canal_lining.jpg', 'DURING_WORK', 'Und Main Canal M15 CC panel lining work at Ch 3.2 km.', 22.65000000, 70.28000000, '2026-01-12 11:20:00');

-- ------------------------------------------------------------
-- 10. ISSUES / DEFECTS & UPDATES & RE-INSPECTIONS
-- ------------------------------------------------------------
INSERT INTO issues (id, issue_code, site_id, visit_id, title, description, category, severity, location_or_chainage, reported_date, recommended_action, target_date, status, resolution_notes, resolved_date, reported_by) VALUES
  ('d0000000-0000-0000-0000-000000000001', 'ISS-2608-0011', 'b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000011', 'Longitudinal Crack in Downstream RCC Apron', 'A 1.8m longitudinal crack of 3mm width was observed in the downstream apron concrete slab following high flood discharge.', 'Structural Defect', 'HIGH', 'Downstream Apron Ch 0+015m', '2026-08-25', 'V-groove groove cutting along crack, fixing nipples, high pressure epoxy injection, and top polymer resin coat.', '2026-09-15', 'CLOSED', 'Crack completely pressure grouted with structural epoxy resin and covered with M25 concrete patch. Re-inspected and non-destructive hammer tested (31.5 N/mm²). Closed.', '2026-09-18', 'a0000000-0000-0000-0000-000000000002'),
  ('d0000000-0000-0000-0000-000000000002', 'ISS-2609-0003', 'b0000000-0000-0000-0000-000000000003', NULL, 'Abutment Masonry Mortar Joint Erosion', 'Minor mortar joint erosion observed on left abutment wall of Ruparel Dam spillway.', 'Masonry Defect', 'MEDIUM', 'Left Abutment Wall', '2026-09-20', 'Raking of loose mortar and pressure pointing with 1:3 cement sand mortar with water proofing compound.', '2026-10-10', 'RECTIFICATION_REQUIRED', NULL, NULL, 'a0000000-0000-0000-0000-000000000003'),
  ('d0000000-0000-0000-0000-000000000003', 'ISS-2609-0008', 'b0000000-0000-0000-0000-000000000008', NULL, 'Lining Joint Sealant Displacement', 'Polysulfide sealant displaced along 12m section of Lalpur canal lining joint.', 'Joint Defect', 'LOW', 'Lalpur Canal Ch 8+400m', '2026-09-19', 'Clean joint groove, apply primer, and re-fill polysulfide sealant.', '2026-10-05', 'OPEN', NULL, NULL, 'a0000000-0000-0000-0000-000000000002');

-- Issue History Timeline Updates for ISS-2608-0011
INSERT INTO issue_updates (issue_id, update_type, description, old_status, new_status, updated_by, created_at) VALUES
  ('d0000000-0000-0000-0000-000000000001', 'REPORTED', 'Issue reported during post-heavy rain visit #10. 1.8m crack observed in downstream apron.', NULL, 'OPEN', 'a0000000-0000-0000-0000-000000000002', '2026-08-25 11:30:00'),
  ('d0000000-0000-0000-0000-000000000001', 'RECTIFICATION_REQUESTED', 'Formal notice issued to contractor requesting epoxy resin injection rectification by 15 Sept 2026.', 'OPEN', 'RECTIFICATION_REQUIRED', 'a0000000-0000-0000-0000-000000000002', '2026-08-28 10:00:00'),
  ('d0000000-0000-0000-0000-000000000001', 'RECTIFICATION_COMPLETED', 'Contractor completed epoxy resin pressure injection and M25 patch work.', 'RECTIFICATION_REQUIRED', 'REINSPECTION_REQUIRED', 'a0000000-0000-0000-0000-000000000002', '2026-09-10 16:00:00'),
  ('d0000000-0000-0000-0000-000000000001', 'REINSPECTED', 'Deputy Executive Engineer conducted re-inspection visit #12. Non-destructive test passed.', 'REINSPECTION_REQUIRED', 'VERIFIED', 'a0000000-0000-0000-0000-000000000002', '2026-09-18 11:00:00'),
  ('d0000000-0000-0000-0000-000000000001', 'CLOSED', 'Issue verified sound and closed in system records.', 'VERIFIED', 'CLOSED', 'a0000000-0000-0000-0000-000000000002', '2026-09-18 11:15:00');

-- Re-inspection Record
INSERT INTO reinspections (issue_id, site_id, scheduled_date, completed_date, officer_id, observation, result, remarks) VALUES
  ('d0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000011', '2026-09-18', '2026-09-18', 'a0000000-0000-0000-0000-000000000002', 'Epoxy grout injection sound. No crack movement observed. Concrete rebound number 31.5 N/mm².', 'RESOLVED', 'Issue closed successfully.');

-- ------------------------------------------------------------
-- 11. REPORTS & DOCUMENTS
-- ------------------------------------------------------------
INSERT INTO reports (site_id, visit_id, report_type, title, description, file_url, generated_by) VALUES
  ('b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000015', 'INSPECTION', 'SITE INSPECTION REPORT - XYZ CHECK DAM (VISIT #14)', 'Official Quality Control Inspection Report for XYZ Check Dam following post-monsoon audit.', '/reports/XYZ_Check_Dam_Inspection_Report_Visit14.pdf', 'a0000000-0000-0000-0000-000000000002'),
  ('b0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000021', 'INSPECTION', 'SITE INSPECTION REPORT - UND-1 DAM', 'Gallery seepage and spillway inspection report for Und-1 Dam.', '/reports/Und1_Dam_Inspection_Report.pdf', 'a0000000-0000-0000-0000-000000000002');

INSERT INTO documents (site_id, visit_id, doc_type, title, description, file_url, file_name, file_size, uploaded_by) VALUES
  ('b0000000-0000-0000-0000-000000000011', NULL, 'TECHNICAL', 'Approved Engineering Design Drawing - XYZ Check Dam', 'Sanctioned structural drawing showing weir body wall, apron, and wing walls details.', '/docs/XYZ_Check_Dam_Approved_Drawing.pdf', 'XYZ_Check_Dam_Approved_Drawing.pdf', 2450000, 'a0000000-0000-0000-0000-000000000001'),
  ('b0000000-0000-0000-0000-000000000011', 'c0000000-0000-0000-0000-000000000013', 'TEST_REPORT', 'GERI Epoxy Injection & Non-Destructive Test Report', 'Laboratory certificate for epoxy injection viscosity and rebound hammer strength test.', '/docs/GERI_Epoxy_Test_Report.pdf', 'GERI_Epoxy_Test_Report.pdf', 1120000, 'a0000000-0000-0000-0000-000000000002');

-- ------------------------------------------------------------
-- 12. NOTIFICATIONS
-- ------------------------------------------------------------
INSERT INTO notifications (user_id, type, title, message, link, is_read) VALUES
  ('a0000000-0000-0000-0000-000000000002', 'REINSPECTION_DUE', 'Re-inspection Due: Ruparel Dam Spillway', 'Rectification requested for mortar joint erosion at Ruparel Dam spillway abutment.', '/sites/b0000000-0000-0000-0000-000000000003/issues', false),
  ('a0000000-0000-0000-0000-000000000002', 'ISSUE_OPEN', 'New Quality Defect Logged: Lalpur Canal', 'Joint sealant displacement reported at Lalpur Branch Canal Ch 8+400m.', '/sites/b0000000-0000-0000-0000-000000000008/issues', false),
  ('a0000000-0000-0000-0000-000000000002', 'VISIT_UPCOMING', 'Upcoming Site Inspection: Und-1 Dam', 'Scheduled gallery seepage monitoring visit for Und-1 Dam in October.', '/sites/b0000000-0000-0000-0000-000000000001/visits', true);
