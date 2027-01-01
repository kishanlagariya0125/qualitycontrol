import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { SiteVisit, InspectionChecklist, InspectionObservation, Measurement, QualityTest, Issue, LabCriterion, LabReportRequest } from '@/lib/types';
import { formatDate, formatSiteLocation, formatStructureType, formatChecklistResult } from '@/lib/format';

export interface PDFReportData {
  site: {
    site_name: string;
    site_code: string;
    structure_type: string;
    village: string | null;
    taluka: string | null;
    district: string | null;
    state?: string | null;
    pincode?: string | null;
    address?: string | null;
    status: string;
    latitude?: number | null;
    longitude?: number | null;
    first_inspection_date?: string | null;
    last_inspection_date?: string | null;
  };
  visit: SiteVisit;
  checklists: InspectionChecklist[];
  observations: InspectionObservation[];
  measurements: Measurement[];
  tests: QualityTest[];
  labRequests?: LabReportRequest[];
  issues: Issue[];
  officerName: string;
  officerSignatureData?: string | null;
  siteVerifierRole?: string | null;
  siteVerifierName?: string | null;
  siteEngineerName?: string | null;
}

type PDFDocument = jsPDF & { lastAutoTable: { finalY: number } };

function displayValue(value: unknown, fallback = '—'): string {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function formatReading(reading: LabReportRequest['readings'][number]): string {
  if (reading.raw_value !== null && reading.raw_value !== undefined && reading.raw_value !== '') {
    return `${reading.raw_value}${reading.raw_unit ? ` ${reading.raw_unit}` : ''}`;
  }
  if (reading.value_text) return reading.value_text;
  if (reading.value_boolean !== null && reading.value_boolean !== undefined) return reading.value_boolean ? 'true' : 'false';
  return '—';
}

function formatNormalizedReading(reading: LabReportRequest['readings'][number]): string {
  if (reading.normalized_value !== null && reading.normalized_value !== undefined) {
    return `${reading.normalized_value}${reading.normalized_unit ? ` ${reading.normalized_unit}` : ''}`;
  }
  if (reading.value_text) return reading.value_text;
  if (reading.value_boolean !== null && reading.value_boolean !== undefined) return reading.value_boolean ? 'true' : 'false';
  return '—';
}

function formatCriterion(criterion: LabCriterion | undefined): string {
  if (!criterion) return 'No criterion captured';
  const rule = criterion.criterionText || [
    criterion.operator || '',
    criterion.minimum !== null && criterion.minimum !== undefined ? `min ${criterion.minimum}` : '',
    criterion.maximum !== null && criterion.maximum !== undefined ? `max ${criterion.maximum}` : '',
    criterion.expectedText ? `expected ${criterion.expectedText}` : '',
  ].filter(Boolean).join(' ');
  const evidence = criterion.evidenceStatus || (criterion.verified ? 'VERIFIED' : 'UNVERIFIED');
  return `${rule || 'No evaluation rule'} [${evidence}]${criterion.sourceReference ? `\nSource: ${criterion.sourceReference}` : ''}`;
}

function formatEvaluation(result: Record<string, unknown> | undefined, overallStatus: string | undefined): string {
  if (!result) return overallStatus ? overallStatus.replaceAll('_', ' ') : 'NOT EVALUATED';
  const status = displayValue(result.status, overallStatus || 'NOT EVALUATED').replaceAll('_', ' ');
  const reason = result.reason ? `\n${displayValue(result.reason)}` : '';
  return `${status}${reason}`;
}

export function generatePDFReport(data: PDFReportData): jsPDF {
  const { site, visit, checklists, observations, measurements, tests, labRequests = [], issues, officerName, officerSignatureData, siteVerifierRole, siteVerifierName, siteEngineerName } = data;
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  }) as PDFDocument;

  const typedDoc = doc;

  const pageWidth = doc.internal.pageSize.getWidth();

  // Government Header
  doc.setFillColor(15, 60, 120); // Dark Navy Blue Header Bar
  doc.rect(0, 0, pageWidth, 24, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('GOVERNMENT OF GUJARAT', pageWidth / 2, 7, { align: 'center' });
  doc.setFontSize(12);
  doc.text('Narmada Water Resources, Water Supply & Kalpsar Department', pageWidth / 2, 13, { align: 'center' });
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Quality Control Sub-Division, Jamnagar, Gujarat', pageWidth / 2, 19, { align: 'center' });

  // Title Banner
  doc.setTextColor(15, 60, 120);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('SITE INSPECTION REPORT', pageWidth / 2, 32, { align: 'center' });
  doc.setLineWidth(0.5);
  doc.setDrawColor(15, 60, 120);
  doc.line(15, 35, pageWidth - 15, 35);

  let currentY = 42;

  // 1. Site & Inspection Details Grid
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 60, 120);
  doc.text('1. SITE & VISIT INFORMATION', 15, currentY);
  currentY += 4;

  autoTable(doc, {
    startY: currentY,
    head: [['Field', 'Details', 'Field', 'Details']],
    body: [
      ['Site Name', site.site_name, 'Site Code', site.site_code],
      ['Structure Type', formatStructureType(site.structure_type), 'Status', site.status],
      ['Location', formatSiteLocation(site), 'District / State', `${site.district || '—'}, ${site.state || '—'}`],
      ['GPS Location', `${site.latitude || '—'}, ${site.longitude || '—'}`, 'Visit Number', `Visit #${visit.visit_number}`],
      ['Visit Date', formatDate(visit.visit_date), 'Work Stage', visit.work_stage || '—'],
      ['Inspecting Officer', officerName, 'Next Inspection', formatDate(visit.next_inspection_date)],
    ],
    theme: 'grid',
    headStyles: { fillColor: [240, 244, 250], textColor: [15, 60, 120], fontStyle: 'bold' },
    styles: { fontSize: 8, cellPadding: 2 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 32 }, 2: { fontStyle: 'bold', cellWidth: 32 } },
  });

  currentY = typedDoc.lastAutoTable.finalY + 8;

  // 2. Observations & Recommendations
  if (visit.general_observation || visit.quality_observation || visit.recommendations || observations.length > 0) {
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 60, 120);
    doc.text('2. OFFICER OBSERVATIONS & RECOMMENDATIONS', 15, currentY);
    currentY += 4;

    const obsRows: string[][] = [];
    if (visit.general_observation) obsRows.push(['General Observation', visit.general_observation]);
    if (visit.quality_observation) obsRows.push(['Quality Observation', visit.quality_observation]);
    if (visit.recommendations) obsRows.push(['Officer Recommendations', visit.recommendations]);
    observations.forEach((observation) => {
      obsRows.push([`Field Observation${observation.severity ? ` (${observation.severity})` : ''}`, observation.observation]);
    });

    autoTable(doc, {
      startY: currentY,
      head: [['Category', 'Details & Notes']],
      body: obsRows,
      theme: 'grid',
      headStyles: { fillColor: [240, 244, 250], textColor: [15, 60, 120], fontStyle: 'bold' },
      styles: { fontSize: 8, cellPadding: 2 },
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 40 } },
    });

    currentY = typedDoc.lastAutoTable.finalY + 8;
  }

  // 3. Structure Checklist Evaluation
  if (checklists.length > 0) {
    if (currentY > 230) { doc.addPage(); currentY = 20; }

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 60, 120);
    doc.text('3. STRUCTURE QUALITY CHECKLIST', 15, currentY);
    currentY += 4;

    const checkBody = checklists.map((c, i) => [
      (i + 1).toString(),
      c.item_name,
      formatChecklistResult(c.result),
      c.reference_value || '—',
      c.observed_value || '—',
      c.remarks || '—',
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['#', 'Checklist Item', 'Result', 'Ref Value', 'Observed', 'Remarks']],
      body: checkBody,
      theme: 'grid',
      headStyles: { fillColor: [15, 60, 120], textColor: [255, 255, 255] },
      styles: { fontSize: 8, cellPadding: 2 },
      columnStyles: { 0: { cellWidth: 8 }, 2: { fontStyle: 'bold' } },
    });

    currentY = typedDoc.lastAutoTable.finalY + 8;
  }

  // 4. Measurements
  if (measurements.length > 0) {
    if (currentY > 230) { doc.addPage(); currentY = 20; }

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 60, 120);
    doc.text('4. FIELD MEASUREMENTS RECORDED', 15, currentY);
    currentY += 4;

    const measBody = measurements.map((m) => [
      m.parameter,
      m.location_or_chainage || '—',
      m.reference_value !== null ? `${m.reference_value} ${m.unit}` : '—',
      m.observed_value !== null ? `${m.observed_value} ${m.unit}` : '—',
      m.remarks || '—',
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['Parameter', 'Location / Chainage', 'Reference', 'Observed', 'Remarks']],
      body: measBody,
      theme: 'grid',
      headStyles: { fillColor: [240, 244, 250], textColor: [15, 60, 120] },
      styles: { fontSize: 8, cellPadding: 2 },
    });

    currentY = typedDoc.lastAutoTable.finalY + 8;
  }

  // 5. Quality Tests
  if (tests.length > 0) {
    if (currentY > 230) { doc.addPage(); currentY = 20; }

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 60, 120);
    doc.text('5. MATERIAL & QUALITY TESTS', 15, currentY);
    currentY += 4;

    const testBody = tests.map((t) => [
      t.sample_id || '—',
      t.material,
      t.test_type,
      t.reference_value || '—',
      t.actual_result || '—',
      t.result,
      t.laboratory || '—',
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['Sample ID', 'Material', 'Test Type', 'Reference', 'Actual Result', 'Status', 'Laboratory']],
      body: testBody,
      theme: 'grid',
      headStyles: { fillColor: [240, 244, 250], textColor: [15, 60, 120] },
      styles: { fontSize: 8, cellPadding: 2 },
      columnStyles: { 5: { fontStyle: 'bold' } },
    });

    currentY = typedDoc.lastAutoTable.finalY + 8;
  }

  // 6. Material testing requests and criterion evidence
  if (labRequests.length > 0) {
    if (currentY > 230) { doc.addPage(); currentY = 20; }

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 60, 120);
    doc.text('6. MATERIAL TESTING REQUESTS & CRITERION EVIDENCE', 15, currentY);
    currentY += 4;

    const labBody = labRequests.map((request) => [
      request.request_code,
      request.sample_code || '—',
      request.material_description || '—',
      request.test_name || '—',
      request.method_code || 'Book method',
      request.status.replaceAll('_', ' '),
      request.evidence_status || 'CUSTOM / UNCLASSIFIED',
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['Request', 'Sample', 'Material', 'Test', 'Method', 'Result status', 'Criterion evidence']],
      body: labBody,
      theme: 'grid',
      headStyles: { fillColor: [240, 244, 250], textColor: [15, 60, 120] },
      styles: { fontSize: 7, cellPadding: 2 },
      columnStyles: { 0: { fontStyle: 'bold' }, 5: { fontStyle: 'bold' }, 6: { fontStyle: 'bold' } },
    });

    currentY = typedDoc.lastAutoTable.finalY + 8;

    labRequests.forEach((request) => {
      if (currentY > 245) { doc.addPage(); currentY = 20; }

      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 60, 120);
      doc.text(`${request.request_code} - ${request.test_name || 'Laboratory test'}`, 15, currentY);
      currentY += 4;
      const selectedMethod = request.book_methods?.find((method) => method.code === request.method_code);
      if (request.book_group_name || selectedMethod) {
        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(70, 70, 70);
        doc.text(`Book workflow: ${request.book_group_name || 'Material testing'} · Method: ${selectedMethod?.name || request.method_code || 'Not selected'}`, 15, currentY);
        currentY += 3.5;
      }

      const criteria = request.criteria || [];
      const evaluationResults = request.evaluation?.results || [];
      const readingBody = request.readings.length > 0
        ? request.readings.map((reading) => {
          const criterion = criteria.find((item) => item.parameterCode === reading.parameter_code);
          const evaluation = evaluationResults.find((item) => String(item.parameterCode || '') === reading.parameter_code);
          return [
            reading.parameter_code,
            `${formatReading(reading)}\nRevision ${reading.revision_no}`,
            formatNormalizedReading(reading),
            formatCriterion(criterion),
            formatEvaluation(evaluation, request.evaluation?.status),
          ];
        })
        : [['—', 'No readings recorded', '—', '—', request.evaluation?.status?.replaceAll('_', ' ') || 'NOT EVALUATED']];

      autoTable(doc, {
        startY: currentY,
        head: [['Parameter', 'Recorded reading', 'Normalized reading', 'Criterion / evidence', 'Evaluation']],
        body: readingBody,
        theme: 'grid',
        headStyles: { fillColor: [226, 237, 252], textColor: [15, 60, 120], fontStyle: 'bold' },
        styles: { fontSize: 6.5, cellPadding: 1.5, overflow: 'linebreak' },
        columnStyles: {
          0: { cellWidth: 28, fontStyle: 'bold' },
          1: { cellWidth: 35 },
          2: { cellWidth: 32 },
          3: { cellWidth: 50 },
          4: { cellWidth: 35, fontStyle: 'bold' },
        },
      });
      currentY = typedDoc.lastAutoTable.finalY + 3;

      if (request.calculation) {
        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(50, 50, 50);
        doc.text(`Calculation: ${request.calculation.formulaKey} v${request.calculation.formulaVersion}`, 15, currentY);
        currentY += 3.5;
        if (request.calculation.breakdown) {
          doc.text(`Method: ${request.calculation.breakdown}`, 15, currentY, { maxWidth: pageWidth - 30 });
          currentY += 3.5;
        }
        doc.text(`Outputs: ${displayValue(request.calculation.outputs)}`, 15, currentY, { maxWidth: pageWidth - 30 });
        currentY += 4;
      }

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(50, 50, 50);
      doc.text(`Overall evaluation: ${request.evaluation?.status?.replaceAll('_', ' ') || 'NOT EVALUATED'}`, 15, currentY);
      currentY += 3.5;
      if (request.evaluation?.remarks) {
        doc.setFont('helvetica', 'normal');
        doc.text(`Evaluation remarks: ${request.evaluation.remarks}`, 15, currentY, { maxWidth: pageWidth - 30 });
        currentY += 4;
      }
      currentY += 3;
    });
  }

  // 7. Issues & Rectification Directives
  if (issues.length > 0) {
    if (currentY > 230) { doc.addPage(); currentY = 20; }

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 60, 120);
    doc.text('7. IDENTIFIED DEFECTS & ISSUES LOGGED', 15, currentY);
    currentY += 4;

    const issueBody = issues.map((iss) => [
      iss.issue_code,
      iss.title,
      iss.severity,
      iss.status,
      iss.recommended_action || '—',
      formatDate(iss.target_date),
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['Issue Code', 'Title', 'Severity', 'Status', 'Recommended Action', 'Target Date']],
      body: issueBody,
      theme: 'grid',
      headStyles: { fillColor: [220, 50, 50], textColor: [255, 255, 255] },
      styles: { fontSize: 8, cellPadding: 2 },
      columnStyles: { 0: { fontStyle: 'bold' } },
    });

    currentY = typedDoc.lastAutoTable.finalY + 8;
  }

  // Signature Block
  if (currentY > 240) { doc.addPage(); currentY = 30; } else { currentY += 15; }

  doc.setLineWidth(0.3);
  doc.setDrawColor(150, 150, 150);
  doc.line(15, currentY, 80, currentY);
  doc.line(130, currentY, 195, currentY);

  if (officerSignatureData) {
    try {
      doc.addImage(officerSignatureData, 'PNG', 132, currentY - 18, 52, 16);
    } catch {
      // A malformed optional signature must not prevent report generation.
    }
  }

  doc.setFontSize(9);
  doc.setTextColor(50, 50, 50);
  doc.setFont('helvetica', 'bold');
  doc.text('Site Engineer / Representative', 15, currentY + 5);
  doc.text('Testing Officer Signature', 130, currentY + 5);

  doc.setFont('helvetica', 'normal');
  doc.text(`Name: ${siteEngineerName || '_______________________'}`, 15, currentY + 11);
  doc.text(`Name: ${officerName}`, 130, currentY + 11);
  doc.text(`Designation: Site Engineer`, 15, currentY + 16);
  doc.text(`Verified by: ${siteVerifierName || 'Pending approval'}`, 130, currentY + 16);
  doc.text(`Role: ${siteVerifierRole || 'Pending approval'}`, 130, currentY + 21);
  doc.text(`Date: ${formatDate(visit.visit_date)}`, 15, currentY + 21);

  // Footer on all pages
  const pageCount = (doc.internal as unknown as { getNumberOfPages: () => number }).getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(120, 120, 120);
    doc.text(
      `Narmada Water Resources, Water Supply & Kalpsar Department | QC Sub-Division, Jamnagar | Page ${i} of ${pageCount}`,
      pageWidth / 2,
      290,
      { align: 'center' }
    );
  }

  return doc;
}

/** A separate transparent calculation/audit document for officers and reviewers. */
export function generateCalculationPDFReport(data: PDFReportData): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }) as PDFDocument;
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 18;
  const ensureSpace = (height = 18) => { if (y + height > 275) { doc.addPage(); y = 18; } };
  const line = (label: string, value: unknown) => {
    ensureSpace(8);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text(`${label}:`, 15, y);
    doc.setFont('helvetica', 'normal');
    const wrapped = doc.splitTextToSize(displayValue(value), pageWidth - 55);
    doc.text(wrapped, 48, y);
    y += Math.max(5, wrapped.length * 3.5);
  };
  doc.setFillColor(15, 60, 120); doc.rect(0, 0, pageWidth, 13, 'F');
  doc.setTextColor(255, 255, 255); doc.setFontSize(11); doc.setFont('helvetica', 'bold');
  doc.text('QUALITY CONTROL — CALCULATION & AUDIT REPORT', pageWidth / 2, 8, { align: 'center' });
  doc.setTextColor(15, 60, 120); doc.setFontSize(12); doc.text(data.site.site_name, 15, y); y += 7;
  line('Site code', data.site.site_code); line('Visit', `#${data.visit.visit_number} — ${formatDate(data.visit.visit_date)}`); line('Testing officer', data.officerName);
  y += 2;
  data.labRequests?.forEach((request) => {
    ensureSpace(25);
    doc.setFillColor(226, 237, 252); doc.rect(12, y - 4, pageWidth - 24, 8, 'F');
    doc.setTextColor(15, 60, 120); doc.setFontSize(9); doc.setFont('helvetica', 'bold');
    doc.text(`${request.request_code} — ${request.test_name || 'Laboratory test'}`, 15, y); y += 7;
    doc.setTextColor(40, 40, 40); doc.setFontSize(8); doc.setFont('helvetica', 'normal');
    line('Material / method', `${request.material_description || '—'} / ${request.method_code || 'Not selected'}`);
    line('Raw observations', request.readings.map((r) => `${r.parameter_code}=${formatReading(r)}`).join('; ') || 'No observations entered');
    if (request.calculation) {
      line('Formula used', `${request.calculation.formulaKey} v${request.calculation.formulaVersion}`);
      line('Step-by-step calculation', request.calculation.breakdown || 'Calculation breakdown not available');
      line('Substituted values', request.calculation.inputs);
      line('Final result', request.calculation.outputs);
    } else {
      line('Calculation', 'Not completed from the supplied observations');
    }
    line('Acceptance limit', (request.criteria || []).map((c) => formatCriterion(c)).join(' | ') || 'No applicable criterion captured');
    line('Evaluation', request.evaluation?.status || 'NOT EVALUATED');
    line('Confidence level', request.evaluation?.confidenceLevel || 'LOW');
    line('Confidence reason', request.evaluation?.confidenceReason || 'Required verification data is missing.');
    if (request.evaluation?.correctionReason) line('Correction reason', request.evaluation.correctionReason);
    y += 4;
  });
  ensureSpace(30); y += 5;
  doc.setDrawColor(120, 120, 120); doc.line(15, y, 80, y); doc.line(130, y, 195, y);
  doc.setFontSize(8); doc.setTextColor(50, 50, 50); doc.setFont('helvetica', 'bold');
  doc.text('Testing officer', 15, y + 5); doc.text('Verifier / approver', 130, y + 5);
  doc.setFont('helvetica', 'normal'); doc.text(data.officerName, 15, y + 10); doc.text(`${data.siteVerifierName || 'Pending'} (${data.siteVerifierRole || 'Pending'})`, 130, y + 10);
  const pages = (doc.internal as unknown as { getNumberOfPages: () => number }).getNumberOfPages();
  for (let index = 1; index <= pages; index += 1) { doc.setPage(index); doc.setFontSize(7); doc.setTextColor(120, 120, 120); doc.text(`Calculation audit | Page ${index} of ${pages}`, pageWidth / 2, 290, { align: 'center' }); }
  return doc;
}
