'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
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
import { createIssueAction } from '@/app/actions/issues';
import { generateCalculationPDFReport, generatePDFReport } from '@/lib/pdf-generator';
import { recordReportAction } from '@/app/actions/reports';
import { issueSeverities } from '@/lib/validations';
import { formatIssueSeverity } from '@/lib/format';
import { SiteVisit, InspectionChecklist, InspectionObservation, Measurement, QualityTest, Issue, LabReportRequest } from '@/lib/types';
import { FileDown, PlusCircle, Camera, Ruler, FileCheck2, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { PhotoUploadForm } from '@/components/photos/photo-upload-form';
import { NewTestRequestForm } from '@/components/laboratory/new-test-request-form';
import { LabCatalogue } from '@/lib/queries/laboratory';

interface ActionModalsProps {
  siteId: string;
  visitId: string;
  visit: SiteVisit & { site_name: string; site_code: string; structure_type: string; village: string | null; taluka: string | null; district: string | null; state: string | null; pincode: string | null; address: string | null; latitude: number | null; longitude: number | null };
  checklist: InspectionChecklist[];
  observations: InspectionObservation[];
  measurements: Measurement[];
  tests: QualityTest[];
  issues: Issue[];
  labReportRequests: LabReportRequest[];
  labCatalogue: LabCatalogue;
  officerSignatureData?: string | null;
  verifierContacts: Array<{ id: string; email: string; full_name: string; designation: string | null; role: string }>;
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
  labReportRequests,
  labCatalogue,
  officerSignatureData,
  verifierContacts,
}: ActionModalsProps) {
  const [obsOpen, setObsOpen] = useState(false);
  const [measOpen, setMeasOpen] = useState(false);
  const [testOpen, setTestOpen] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [issueOpen, setIssueOpen] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [signatureData, setSignatureData] = useState<string | null>(officerSignatureData || null);
  const [verifierRole, setVerifierRole] = useState('Deputy Executive Engineer');
  const [verifierName, setVerifierName] = useState('');
  const [verifierEmail, setVerifierEmail] = useState('');
  const [siteEngineerName, setSiteEngineerName] = useState('');
  const [selectedVerifierId, setSelectedVerifierId] = useState('');
  const router = useRouter();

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
          state: visit.state,
          pincode: visit.pincode,
          address: visit.address,
          status: visit.status,
          first_inspection_date: visit.visit_date,
          last_inspection_date: visit.visit_date,
        },
        visit,
        checklists: checklist,
        observations,
        measurements,
        tests,
        labRequests: labReportRequests,
        issues,
        officerName: visit.officer_name || 'Er. D. M. Solanki (QC Officer)',
          officerSignatureData: signatureData,
          siteVerifierRole: verifierRole,
          siteVerifierName: verifierName,
          siteEngineerName,
      });

      const calculationPdf = generateCalculationPDFReport({
        site: {
          site_name: visit.site_name, site_code: visit.site_code, structure_type: visit.structure_type,
          village: visit.village, taluka: visit.taluka, district: visit.district, state: visit.state,
          pincode: visit.pincode, address: visit.address, status: visit.status,
          first_inspection_date: visit.visit_date, last_inspection_date: visit.visit_date,
        }, visit, checklists: checklist, observations, measurements, tests,
        labRequests: labReportRequests, issues,
        officerName: visit.officer_name || 'Er. D. M. Solanki (QC Officer)',
        officerSignatureData: signatureData, siteVerifierRole: verifierRole,
        siteVerifierName: verifierName, siteEngineerName,
      });

      const fileName = `${visit.site_code}_Visit_${visit.visit_number}_Inspection_Report.pdf`;
      const calculationFileName = `${visit.site_code}_Visit_${visit.visit_number}_Calculation_Audit_Report.pdf`;
      pdf.save(fileName);
      calculationPdf.save(calculationFileName);

      await recordReportAction({
        siteId,
        visitId,
        title: `SITE INSPECTION REPORT - ${visit.site_name} (VISIT #${visit.visit_number})`,
        description: `Official Quality Control Inspection PDF Report generated on ${new Date().toLocaleDateString()}`,
        fileUrl: `/reports/${fileName}`,
        fileData: pdf.output('datauristring'),
        calculationFileUrl: `/reports/${calculationFileName}`,
        calculationFileData: calculationPdf.output('datauristring'),
        signatureData: signatureData || undefined,
        testingOfficerName: visit.officer_name || 'QC Officer',
        siteVerifierRole: verifierRole,
        siteVerifierName: verifierName,
        siteVerifierEmail: verifierEmail || undefined,
        siteEngineerName,
      });

      toast.success(verifierEmail ? 'Both PDFs generated. The verifier approval email has been sent.' : 'Both PDFs generated and downloaded successfully.');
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
      <Dialog>
        <DialogTrigger render={<Button disabled={generatingPdf} className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs shadow-xs" />}>
          <FileDown className="h-4 w-4 mr-1.5" /> Generate Inspection Report
        </DialogTrigger>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Report signatures and approval</DialogTitle>
            <DialogDescription className="text-xs">Generate the main QC report and the separate calculation/audit PDF.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs">
            <div className="rounded border border-blue-100 bg-blue-50 p-2 text-blue-900">The saved officer signature is reused automatically. A new upload replaces it for future reports.</div>
            <div><Label>Officer signature (PNG/JPG)</Label><Input type="file" accept="image/png,image/jpeg" className="mt-1" onChange={(event) => {
              const file = event.target.files?.[0]; if (!file) return;
              if (file.size > 1024 * 1024) { toast.error('Signature must be smaller than 1 MB.'); return; }
              const reader = new FileReader(); reader.onload = () => setSignatureData(typeof reader.result === 'string' ? reader.result : null); reader.readAsDataURL(file);
            }} /></div>
            <div><Label>Site engineer / representative name</Label><Input value={siteEngineerName} onChange={(event) => setSiteEngineerName(event.target.value)} placeholder="Name printed in the report" /></div>
            <div><Label>Verifier role</Label><select className="mt-1 h-10 w-full rounded-md border border-slate-200 bg-white px-3" value={verifierRole} onChange={(event) => setVerifierRole(event.target.value)}><option>Deputy Executive Engineer</option><option>Sectional Officer</option><option>Deputy Engineer</option><option>Site Engineer</option></select></div>
            <div><Label>Choose verifier from active officers</Label><select className="mt-1 h-10 w-full rounded-md border border-slate-200 bg-white px-3" value={selectedVerifierId} onChange={(event) => { const contact = verifierContacts.find((item) => item.id === event.target.value); setSelectedVerifierId(event.target.value); setVerifierName(contact?.full_name || ''); setVerifierEmail(contact?.email || ''); if (contact?.designation) setVerifierRole(contact.designation); }}><option value="">Select an officer (or enter manually below)</option>{verifierContacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.full_name} — {contact.designation || contact.role} — {contact.email}</option>)}</select></div>
            <div><Label>Verifier name</Label><Input value={verifierName} onChange={(event) => setVerifierName(event.target.value)} placeholder="Approving officer name" /></div>
            <div><Label>Verifier email</Label><Input type="email" value={verifierEmail} onChange={(event) => setVerifierEmail(event.target.value)} placeholder="Approval email address" /></div>
            <Button type="button" onClick={handleDownloadPDF} disabled={generatingPdf} className="w-full bg-emerald-700 text-white">{generatingPdf ? 'Generating both PDFs…' : 'Generate, download and request approval'}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Observation Modal */}
      <Dialog open={obsOpen} onOpenChange={setObsOpen}>
        <DialogTrigger render={<Button variant="outline" size="sm" className="text-xs" />}>
          <PlusCircle className="h-3.5 w-3.5 mr-1" /> Add Observation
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
        <DialogTrigger render={<Button variant="outline" size="sm" className="text-xs" />}>
          <Ruler className="h-3.5 w-3.5 mr-1" /> Add Measurement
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
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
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
        <DialogTrigger render={<Button variant="outline" size="sm" className="text-xs" />}>
          <FileCheck2 className="h-3.5 w-3.5 mr-1" /> Add Quality Test
        </DialogTrigger>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">New laboratory test request</DialogTitle>
            <DialogDescription className="text-xs">Register a sample, select its material-specific test, and preserve the criteria used for evaluation.</DialogDescription>
          </DialogHeader>
          <NewTestRequestForm
            sites={[{ id: siteId, site_code: visit.site_code, site_name: visit.site_name }]}
            visits={[visit]}
            categories={labCatalogue.categories}
            materialTypes={labCatalogue.materialTypes}
            definitions={labCatalogue.definitions}
            initialSiteId={siteId}
            initialVisitId={visitId}
            redirectTo={null}
              onSuccess={() => {
                setTestOpen(false);
                router.refresh();
              }}
          />
        </DialogContent>
      </Dialog>

      {/* Upload Photo Modal */}
      <Dialog open={photoOpen} onOpenChange={setPhotoOpen}>
        <DialogTrigger render={<Button variant="outline" size="sm" className="text-xs" />}>
          <Camera className="h-3.5 w-3.5 mr-1" /> Upload Photo
        </DialogTrigger>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Upload Site Photo</DialogTitle>
          </DialogHeader>
          <PhotoUploadForm
            siteId={siteId}
            visitId={visitId}
            visit={{
              site_name: visit.site_name,
              visit_number: visit.visit_number,
              village: visit.village,
              taluka: visit.taluka,
              district: visit.district,
              state: visit.state,
              pincode: visit.pincode,
              address: visit.address,
              latitude: visit.latitude,
              longitude: visit.longitude,
            }}
            onSuccess={() => setPhotoOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Report Defect Issue Modal */}
      <Dialog open={issueOpen} onOpenChange={setIssueOpen}>
        <DialogTrigger render={<Button variant="destructive" size="sm" className="text-xs" />}>
          <AlertTriangle className="h-3.5 w-3.5 mr-1" /> Report Defect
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
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
