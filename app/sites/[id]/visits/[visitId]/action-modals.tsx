'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { addObservationAction } from '@/app/actions/visits';
import { createMeasurementAction } from '@/app/actions/measurements';
import { createTestAction } from '@/app/actions/tests';
import { uploadPhotoAction } from '@/app/actions/photos';
import { createIssueAction } from '@/app/actions/issues';
import { generatePDFReport } from '@/lib/pdf-generator';
import { recordReportAction } from '@/app/actions/reports';
import { testTypes, photoCategories, issueSeverities } from '@/lib/validations';
import { formatTestType, formatPhotoCategory, formatIssueSeverity } from '@/lib/format';
import { SiteVisit, InspectionChecklist, InspectionObservation, Measurement, QualityTest, Issue } from '@/lib/types';
import { FileDown, PlusCircle, Camera, Ruler, FileCheck2, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

interface ActionModalsProps {
  siteId: string;
  visitId: string;
  visit: SiteVisit & { site_name: string; site_code: string; structure_type: string; village: string | null; taluka: string | null; district: string | null };
  checklist: InspectionChecklist[];
  observations: InspectionObservation[];
  measurements: Measurement[];
  tests: QualityTest[];
  issues: Issue[];
}

export function ActionModals({
  siteId,
  visitId,
  visit,
  checklist,
  observations,
  measurements,
  tests,
  issues,
}: ActionModalsProps) {
  const [obsOpen, setObsOpen] = useState(false);
  const [measOpen, setMeasOpen] = useState(false);
  const [testOpen, setTestOpen] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [issueOpen, setIssueOpen] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  // PDF Generation Handler
  const handleDownloadPDF = async () => {
    try {
      setGeneratingPdf(true);

      const pdf = generatePDFReport({
        site: {
          site_name: visit.site_name,
          site_code: visit.site_code,
          structure_type: visit.structure_type,
          village: visit.village,
          taluka: visit.taluka,
          district: visit.district,
          status: visit.status,
          first_inspection_date: visit.visit_date,
          last_inspection_date: visit.visit_date,
        },
        visit,
        checklists: checklist,
        observations,
        measurements,
        tests,
        issues,
        officerName: visit.officer_name || 'Er. D. M. Solanki (QC Officer)',
      });

      const fileName = `${visit.site_code}_Visit_${visit.visit_number}_Inspection_Report.pdf`;
      pdf.save(fileName);

      await recordReportAction({
        siteId,
        visitId,
        title: `SITE INSPECTION REPORT - ${visit.site_name} (VISIT #${visit.visit_number})`,
        description: `Official Quality Control Inspection PDF Report generated on ${new Date().toLocaleDateString()}`,
        fileUrl: `/reports/${fileName}`,
        fileData: pdf.output('datauristring'),
      });

      toast.success('Inspection Report PDF generated and downloaded successfully!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate PDF report.');
    } finally {
      setGeneratingPdf(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Generate PDF Button */}
      <Button
        onClick={handleDownloadPDF}
        disabled={generatingPdf}
        className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs shadow-xs"
      >
        <FileDown className="h-4 w-4 mr-1.5" />
        {generatingPdf ? 'Generating PDF...' : 'Generate Inspection Report'}
      </Button>

      {/* Add Observation Modal */}
      <Dialog open={obsOpen} onOpenChange={setObsOpen}>
        <DialogTrigger>
          <Button variant="outline" size="sm" className="text-xs">
            <PlusCircle className="h-3.5 w-3.5 mr-1" /> Add Observation
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Add Observation</DialogTitle>
            <DialogDescription className="text-xs">Record field notes for Visit #{visit.visit_number}</DialogDescription>
          </DialogHeader>
          <form
            action={async (fd) => {
              const res = await addObservationAction(siteId, visitId, null, fd);
              if (res?.error) toast.error(res.error);
              else { toast.success('Observation saved.'); setObsOpen(false); }
            }}
            className="space-y-3 text-xs"
          >
            <div className="space-y-1">
              <Label htmlFor="observationType">Category</Label>
              <select id="observationType" name="observationType" className="w-full border rounded p-1.5 text-xs bg-slate-50">
                <option value="GENERAL">General Observation</option>
                <option value="QUALITY">Quality Check</option>
                <option value="CONCRETE">Concrete / Masonry</option>
                <option value="SAFETY">Site Safety</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="observation">Observation Details *</Label>
              <Textarea id="observation" name="observation" required rows={3} className="text-xs" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="locationOrChainage">Location / Chainage</Label>
              <Input id="locationOrChainage" name="locationOrChainage" placeholder="e.g. Ch 2+400m" className="text-xs" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setObsOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-blue-700 text-white">Save Note</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Measurement Modal */}
      <Dialog open={measOpen} onOpenChange={setMeasOpen}>
        <DialogTrigger>
          <Button variant="outline" size="sm" className="text-xs">
            <Ruler className="h-3.5 w-3.5 mr-1" /> Add Measurement
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Record Measurement</DialogTitle>
          </DialogHeader>
          <form
            action={async (fd) => {
              const res = await createMeasurementAction(siteId, visitId, null, fd);
              if (res?.error) toast.error(res.error);
              else { toast.success('Measurement recorded.'); setMeasOpen(false); }
            }}
            className="space-y-3 text-xs"
          >
            <div className="space-y-1">
              <Label htmlFor="parameter">Parameter Name *</Label>
              <Input id="parameter" name="parameter" required placeholder="e.g. Lining Thickness / Apron RL" className="text-xs" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label htmlFor="referenceValue">Reference</Label>
                <Input id="referenceValue" name="referenceValue" type="number" step="0.01" className="text-xs" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="observedValue">Observed</Label>
                <Input id="observedValue" name="observedValue" type="number" step="0.01" className="text-xs" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="unit">Unit *</Label>
                <Input id="unit" name="unit" required placeholder="mm / m / %" className="text-xs" />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="locationOrChainage">Location / Chainage</Label>
              <Input id="locationOrChainage" name="locationOrChainage" placeholder="e.g. Downstream Apron Ch 0+015m" className="text-xs" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="remarks">Remarks</Label>
              <Input id="remarks" name="remarks" className="text-xs" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setMeasOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-blue-700 text-white">Save Measurement</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Quality Test Modal */}
      <Dialog open={testOpen} onOpenChange={setTestOpen}>
        <DialogTrigger>
          <Button variant="outline" size="sm" className="text-xs">
            <FileCheck2 className="h-3.5 w-3.5 mr-1" /> Add Quality Test
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Record Quality Test</DialogTitle>
          </DialogHeader>
          <form
            action={async (fd) => {
              const res = await createTestAction(siteId, visitId, null, fd);
              if (res?.error) toast.error(res.error);
              else { toast.success('Quality test recorded.'); setTestOpen(false); }
            }}
            className="space-y-3 text-xs"
          >
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="material">Material Name *</Label>
                <Input id="material" name="material" required placeholder="e.g. M25 Concrete" className="text-xs" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="testType">Test Type *</Label>
                <select id="testType" name="testType" required className="w-full border rounded p-1.5 text-xs bg-slate-50">
                  {testTypes.map((tt) => (
                    <option key={tt} value={tt}>{formatTestType(tt)}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="sampleId">Sample ID</Label>
                <Input id="sampleId" name="sampleId" placeholder="SMP-2026-01" className="text-xs" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="result">Result Status</Label>
                <select id="result" name="result" className="w-full border rounded p-1.5 text-xs bg-slate-50">
                  <option value="PASS">PASS</option>
                  <option value="FAIL">FAIL</option>
                  <option value="PENDING">PENDING</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="actualResult">Actual Result</Label>
                <Input id="actualResult" name="actualResult" placeholder="e.g. 28.4 N/mm²" className="text-xs" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="laboratory">Testing Lab</Label>
                <Input id="laboratory" name="laboratory" placeholder="QC Lab Jamnagar" className="text-xs" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setTestOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-blue-700 text-white">Save Test</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Upload Photo Modal */}
      <Dialog open={photoOpen} onOpenChange={setPhotoOpen}>
        <DialogTrigger>
          <Button variant="outline" size="sm" className="text-xs">
            <Camera className="h-3.5 w-3.5 mr-1" /> Upload Photo
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Upload Site Photo</DialogTitle>
          </DialogHeader>
          <form
            action={async (fd) => {
              const res = await uploadPhotoAction(siteId, visitId, null, fd);
              if (res?.error) toast.error(res.error);
              else { toast.success('Photo uploaded.'); setPhotoOpen(false); }
            }}
            className="space-y-3 text-xs"
          >
            <div className="space-y-1">
              <Label htmlFor="file">Select Photo File *</Label>
              <Input id="file" name="file" type="file" accept="image/*" required className="text-xs" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="category">Category</Label>
              <select id="category" name="category" className="w-full border rounded p-1.5 text-xs bg-slate-50">
                {photoCategories.map((cat) => (
                  <option key={cat} value={cat}>{formatPhotoCategory(cat)}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="description">Caption / Description</Label>
              <Input id="description" name="description" placeholder="Description of work / defect..." className="text-xs" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setPhotoOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-blue-700 text-white">Upload Image</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Report Defect Issue Modal */}
      <Dialog open={issueOpen} onOpenChange={setIssueOpen}>
        <DialogTrigger>
          <Button variant="destructive" size="sm" className="text-xs">
            <AlertTriangle className="h-3.5 w-3.5 mr-1" /> Report Defect
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold text-red-600">Report Defect Issue</DialogTitle>
          </DialogHeader>
          <form
            action={async (fd) => {
              const res = await createIssueAction(siteId, visitId, null, fd);
              if (res?.error) toast.error(res.error);
              else { toast.success('Defect issue logged.'); setIssueOpen(false); }
            }}
            className="space-y-3 text-xs"
          >
            <div className="space-y-1">
              <Label htmlFor="title">Issue Title *</Label>
              <Input id="title" name="title" required placeholder="e.g. Crack in downstream apron" className="text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="severity">Severity</Label>
                <select id="severity" name="severity" className="w-full border rounded p-1.5 text-xs bg-slate-50">
                  {issueSeverities.map((sev) => (
                    <option key={sev} value={sev}>{formatIssueSeverity(sev)}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="targetDate">Target Rectification Date</Label>
                <Input id="targetDate" name="targetDate" type="date" className="text-xs" />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="description">Detailed Defect Description</Label>
              <Textarea id="description" name="description" rows={3} className="text-xs" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="recommendedAction">Recommended Action</Label>
              <Input id="recommendedAction" name="recommendedAction" placeholder="e.g. Epoxy pressure injection & M25 patch" className="text-xs" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIssueOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-red-600 text-white">Log Defect</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
