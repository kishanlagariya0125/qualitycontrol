# Material-testing analysis

Source priority:

1. `Handbook of field laboratory testing final 2025.pdf` is the primary source.
2. `material_testing.pdf` is a supplementary source only where the 2025 handbook does not contain a test or sub-test.
3. The application must not treat a value as an acceptance limit unless the selected material, grade/class, test method, and governing standard are known. The books refer to IS/IRC/BS standards and some limits are conditional.

The 2025 handbook is a scanned document. The catalog below was extracted by OCR and cross-checked against its table of contents and test sections. The material-testing book is text-readable, but it also says that the latest standard and amendments must be checked before a result is approved.

## 1. Primary handbook catalog

### A. Aggregate testing

1. Sieve analysis
2. Flakiness index
3. Elongation index
4. Material finer than 75 micron / silt content
5. Specific gravity and water absorption
6. Bulk density and voids
7. Aggregate impact value
8. Abrasion value by Los Angeles machine
9. Aggregate crushing value
10. Ten-percent fines value in coarse aggregate
11. Moisture content / surface moisture of aggregate

Important sub-workflows:

- Sieve analysis has separate reporting for coarse aggregate, fine aggregate, and all-in aggregate. The handbook refers to IS 383 grading tables: Table 2 for coarse aggregate, Table 4 for fine aggregate, and Table 5 for all-in aggregate.
- Specific gravity/water absorption has separate coarse-aggregate and sand procedures.
- Flakiness and elongation are separate calculations and also have a combined F.I. + E.I. report field.
- Ten-percent fines requires load calculation from the penetration/load procedure and a BS 882 acceptance reference.

### B. Cement testing

1. Fineness by 90-micron sieve
2. Standard consistency
3. Initial and final setting time
4. Compressive strength of cement mortar cubes at 3, 7, and 28 days
5. Soundness, primarily Le-Chatelier; an autoclave method is also described

### C. Fresh and hardened concrete

1. Slump test for consistency/workability of fresh concrete
2. Compressive strength of cement concrete cubes, including 7- and 28-day testing and statistical review

### D. Burnt clay bricks

1. Compressive strength
2. Water absorption
3. Efflorescence classification: nil, slight, moderate, heavy, or serious

The handbook also contains a separate acid-resistant-brick section with water absorption, compressive strength, and acid-resistance tests. That section should be treated as a specialized brick material family, not silently merged with ordinary burnt-clay brick criteria.

### E. Soil testing

1. Water content in soil
   - Oven-drying method
   - Calcium-carbide / moisture-meter method
2. Standard Proctor / light compaction
3. Modified Proctor / heavy compaction
4. Grain-size analysis of soil
5. Atterberg limits
   - Liquid limit
   - Plastic limit
   - Plasticity index
6. Organic matter / organic carbon
7. Relative density
8. California Bearing Ratio (CBR)
   - Unsoaked
   - Soaked
9. Soil classification
10. Sand-replacement method
   - Small pouring-cylinder workflow
   - Large pouring-cylinder workflow
11. Core-cutter method
12. Specific gravity of soil
13. Differential free swell

Important dependency chains:

- Proctor produces maximum dry density (MDD) and optimum moisture content (OMC), which are used by field-density and CBR workflows.
- Atterberg limits plus grain-size analysis feed the soil-classification workflow.
- Sand replacement and core cutter produce field dry density and compare it with the specified percentage of MDD.
- CBR requires separate reporting at 2.5 mm and 5.0 mm penetration, with the handbook rule for selecting the design value.

### F. Bitumen testing

1. Penetration
2. Ductility
3. Softening point
4. Specific gravity
5. Viscosity
6. Flash and fire point
7. Marshall stability

### G. Water testing

1. Total hardness
2. Sulphate content
3. Total alkalinity
4. pH by electrometric method
5. Chloride content

## 2. Handbook calculation and decision matrix

These are the formulas explicitly stated or directly represented in the handbook report sections. A production implementation should store the inputs and calculated values separately so the calculation can be audited.

| Test | Main inputs | Calculation/result | Handbook decision or reporting rule |
|---|---|---|---|
| Flakiness index | Total sample `A`, flaky fraction `B` | `B / A × 100` | 25% maximum is stated with an SP 23 reference. |
| Elongation index | Total sample `A`, elongated fraction `B` | `B / A × 100` | 25% is stated as a general reference; the selected material specification must be recorded. |
| Aggregate silt/fines | Dry sample and retained/passing weights | Percentage by mass | 3% by mass is stated with IS 383 reference. |
| Aggregate specific gravity | Coarse aggregate weights `A`, `B`, `C` | `C / (B − A)` | Report two tests and their mean. |
| Coarse aggregate absorption | Coarse aggregate weights | `100(B − C) / C` | Generally less than 2% is stated. |
| Fine aggregate specific gravity | Fine aggregate pycnometer inputs `A`, `B`, `C`, `D` | `D / [A − (B − C)]` | Report individual and mean values. |
| Fine aggregate absorption | Fine aggregate inputs | Handbook OCR shows `100(A − D) / D0`; this expression must be checked against the printed page before implementation because the scan character is ambiguous. | Generally less than 2% is stated for water absorption. |
| Bulk density | Container/sample weights and calibrated volume | Mass divided by container volume | Report loose/compacted condition and voids. |
| Voids in aggregate | Bulk density and specific gravity `Gs` | The handbook uses the standard voids relation based on bulk density and `Gs`; exact implementation should be confirmed from the printed page. | Report percentage voids. |
| Aggregate impact value | Fraction passing the specified sieve `B`, original fraction `A` | `B / A × 100` | 45% max for concrete other than wearing surface; 30% max for wearing surface. |
| Los Angeles abrasion | Original sample `W1`, retained post-test sample `W2` | `(W1 − W2) / W1 × 100` | 50% max other than wearing surface; 30% max for wearing surface. |
| Aggregate crushing value | Fines after crushing `B`, original sample `A` | `B / A × 100` | 45% max other than wearing surface; 30% max for wearing surface. |
| Ten-percent fines | Load/penetration observations | Test-specific load calculation followed by ten-percent fines value | Uses BS 882 reference; limit depends on the selected material specification. |
| Surface moisture | Container, sample, displaced water, SSD equivalent | Handbook gives `Vs = Mc + Ms − M`, then percentage moisture relations using `Vs`, `Vd`, and `Ms`. | No fixed universal limit; it varies with site condition. |
| Cement fineness | Initial cement mass `W1`, 90-micron residue `W2` | `W2 / W1 × 100` | Residue not over 10% for OPC and 5% for rapid-hardening cement in the handbook. |
| Cement consistency | Water percentage and Vicat penetration | Select water percentage producing 33–35 mm penetration | Report the percentage water producing the specified penetration. |
| Cement setting time | Mixing time, initial penetration time, final setting time | Initial = `B − A`; final = `C − A` in the handbook report format | Report both times in minutes; limits depend on cement type/standard. |
| Cement mortar strength | Failure load and cube area | Load / loaded area | Report 3-, 7-, and 28-day results; acceptance table depends on cement type. |
| Cement soundness | Le-Chatelier/autoclave length readings | Le-Chatelier expansion is the final minus initial indicator reading; autoclave result uses the handbook length-change expression | Limit depends on cement type and selected standard. |
| Concrete slump | Cone height and subsidence | Slump in millimetres | Handbook states approved mix-design slump ±25 mm. |
| Concrete cube strength | Failure load and cube area | Load / area; report individual, mean, and statistical information | Must comply with IS 456 Table 11 as referenced by the handbook. |
| Brick compressive strength | Maximum failure load and average bed area | Load / average bed-face area | Ordinary brick limit in the handbook: 35 kg/cm² minimum as an IS 1077 reference; class/grade must be captured. |
| Brick water absorption | Dry mass `M1`, wet mass `M2` | `(M2 − M1) / M1 × 100` | Handbook states 15% minimum, but this wording conflicts with the usual “maximum” style of absorption limits; verify the governing edition before coding a pass/fail rule. |
| Brick efflorescence | Visual classification | Nil/slight/moderate/heavy/serious | Qualitative decision; the handbook defines each category by affected area and powdering/flaking. |
| Soil water content | Wet container/specimen and dry container/specimen weights | `(Wet soil − Dry soil) / Dry soil × 100` | Report to two significant figures. |
| Soil organic matter | Dichromate/ferrous-sulphate titration inputs | Handbook gives a titration-based organic-carbon calculation and conversion to organic matter | Generally less than 0.3% is stated. Exact reagent factor must be captured with the method version. |
| CBR | Test load `Pr` and standard load `Ps` | `Pr / Ps × 100` at 2.5 and 5.0 mm | Use 2.5 mm if greater; use 5.0 mm when the specified handbook check requires it. Report both values and selected design CBR. |
| Field density/core cutter | Soil+cutter mass, cutter mass, cutter volume, moisture | Wet density = soil mass / cutter volume; dry density = wet density divided by `(1 + w)` | Compare field dry density with specified percentage of MDD; handbook states a typical 95–98% MDD criterion. |
| Differential free swell | Initial and swollen specimen volumes | Percentage volume increase | Handbook states 50% maximum as a MOST reference. |
| Bitumen penetration | Initial/final dial readings | Difference, reported in 0.1 mm units; mean of three consistent readings | Repeatability bands are given by penetration range. |
| Bitumen ductility | Break distance | Distance stretched before breaking, in cm | Report mean and repeatability/reproducibility checks. |
| Bitumen softening point | Two ring-and-ball temperatures | Mean of duplicate temperatures | Check duplicate agreement using the stated repeatability bands. |
| Bitumen specific gravity | Pyknometer weights `a,b,c,d` or balance weights `e,f` | Pyknometer: `(c−a) / [(b−a) − (d−c)]`; balance: `e / (e−f)` | Report method and test temperature. |
| Bitumen viscosity | Flow time for 50 ml, test temperature, orifice | Flow time in seconds is viscosity for the selected setup | Report temperature and orifice; repeat values should not differ by more than 4% from mean. |
| Bitumen flash/fire point | Temperature at flash and sustained burning | Flash temperature and fire temperature | Report both separately. |
| Marshall stability | Binder content, bulk density, stability, flow, air voids | Plot values for 4–5 binder contents; optimum binder content is average of values at maximum stability, maximum bulk density, and target air voids | The handbook gives 3–5% air voids, commonly 4%, as the selection basis. |
| Water hardness | EDTA titration volume | Handbook gives total hardness as CaCO3 in mg/L from titration volume | Record titrant factor and sample volume; limit is specification-dependent. |
| Water sulphate | Hardness, barium chloride volume, correction inputs | Handbook gives a sulphate formula using `A`, `B`, and `C` | 400 mg/L is stated as permissible for concrete water. |
| Water alkalinity | Titration volume | `10 × V` in the handbook’s stated setup | Record endpoint and acid factor. |
| Water pH | pH-meter reading | Direct pH reading | Drinking-water range 6.5–8.5 is stated; construction-water rule is separately stated and must be completed from the selected standard. |
| Water chloride | Silver nitrate volume and factor | `1000 × V1 × f` in the handbook setup | 500 mg/L is stated for concrete water. |

## 3. Supplementary book: tests missing or more detailed than the handbook

The material-testing book adds the following items. These should be implemented only as supplementary workflows, with their own method/source metadata.

### Cement additions

- Fineness by Blaine air permeability, including bed preparation, calibration, apparatus constant, and specific-surface calculation.
- Soundness by autoclave method as a distinct method, in addition to Le-Chatelier.

### Reinforcement steel (not present in the handbook catalog)

- Tensile test: yield/proof strength, tensile strength, elongation, reduction of area, stress/strain terms, and fracture reporting.
- Bend test.
- Re-bend test.

### Water additions

- Total suspended solids (matter).
- Total solids (matter).
- Acidity.

The supplementary book also gives fuller water procedures for alkalinity, pH, chlorides, and sulphates. The handbook remains the default where both books cover the same test.

### Fresh concrete additions

- Compacting-factor test.
- Vee-Bee consistometer test.

### Hardened concrete additions

- Flexural strength.
- Splitting tensile strength.
- Permeability of concrete, with two referenced methods.
- Rebound hammer test.
- Ultrasonic pulse velocity test.

### Bitumen additions/detail

- Absolute viscosity.
- Kinematic viscosity.
- Solubility in trichloroethylene.

The supplementary book also explains the handbook’s overlapping bitumen tests in greater procedural detail. Marshall stability is present in the primary handbook and must therefore remain a primary workflow.

## 4. Recommended application model

The officer should not create limits and formulas manually. The application should use this hierarchy:

`Material family → Test → Method/sub-test → Material grade/class → Required inputs → Calculated outputs → Acceptance rule → Report`

Example:

`Aggregate → Sieve analysis → Fine aggregate → Selected grading table/zone → sieve weights → retained/passing/F.M. → IS 383 criterion → signed test report`

Every result should store:

- source book (`Handbook 2025` or `Material Testing 2022`)
- standard and edition/reference quoted by the book
- material family, grade/class, and sample identity
- observations and raw inputs
- calculated values and formula version
- acceptance limit, including whether it is max, min, range, or qualitative
- pass/fail/not-applicable status
- warnings when the book gives only a general value or when the standard edition must be confirmed
- officer, date, location, equipment, and attachments

Do not hard-code one generic pass/fail rule for a test such as compressive strength, sieve grading, water absorption, concrete strength, or bitumen viscosity. Those decisions depend on grade, nominal size, exposure/use, age, test method, and the applicable standard table.

## 5. First implementation priority

The safest first release should be:

1. Aggregate sieve analysis with coarse/fine/all-in variants and grading-table selection.
2. Aggregate water absorption/specific gravity.
3. Aggregate impact, abrasion, crushing, flakiness, and elongation.
4. Cement fineness, consistency, setting time, and soundness.
5. Concrete slump and cube compressive strength.
6. Brick compressive strength and water absorption.

These are the most suitable for an initial fully automated workflow because the handbook provides clear inputs, calculations, report structures, and common acceptance references. Soil, water chemistry, reinforcement, advanced concrete NDT, and Marshall mix design should follow as separate modules because their calculations and conditional standards are more complex.

## 6. Questions to confirm before implementation

1. Should the first release implement only the six priority groups above, or should all primary-handbook tests be built before testing begins?
2. For sieve analysis, should the officer select `coarse`, `fine`, or `all-in`, then select the exact nominal size/gradation table or sand zone?
3. For every test, should the officer select a material grade/class and standard edition from a controlled list, or should an admin maintain those limits in a configuration screen?
4. Should a result be `Pass`, `Fail`, or `Review required` when the handbook gives a general value, an ambiguous OCR expression, or a limit that depends on an external standard table?
5. Should the generated report reproduce the book’s printed table layout, or is a clean digital report with the same fields, formulas, and conclusions acceptable?
6. Please confirm the exact reference-book files/editions that the department is authorized to use for acceptance decisions. The books themselves say the latest standards and amendments must be checked.
