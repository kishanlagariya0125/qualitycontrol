'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createLabTestRequestAction } from '@/app/actions/laboratory';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { MaterialCategory, MaterialType, Site, SiteVisit, TestDefinition } from '@/lib/types';

interface Props {
  sites: Array<Pick<Site, 'id' | 'site_code' | 'site_name'>>;
  visits: Array<Pick<SiteVisit, 'id' | 'site_id' | 'visit_number' | 'visit_date'>>;
  categories: MaterialCategory[];
  materialTypes: MaterialType[];
  definitions: TestDefinition[];
  initialSiteId?: string;
  initialVisitId?: string;
  redirectTo?: string | null;
  onSuccess?: () => void;
}

export function NewTestRequestForm({ sites, visits, categories, materialTypes, definitions, initialSiteId = '', initialVisitId = '', redirectTo = '/laboratory', onSuccess }: Props) {
  const [selectedSite, setSelectedSite] = useState(initialSiteId);
  const [selectedVisit, setSelectedVisit] = useState(initialVisitId);
  const [selectedCategory, setSelectedCategory] = useState('');
  const router = useRouter();
  const [state, action, pending] = useActionState(
    async (_previous: Awaited<ReturnType<typeof createLabTestRequestAction>> | null, formData: FormData) => createLabTestRequestAction(formData),
    null
  );

  const siteVisits = useMemo(() => visits.filter((visit) => !selectedSite || visit.site_id === selectedSite), [visits, selectedSite]);
  const types = useMemo(() => materialTypes.filter((type) => !selectedCategory || type.category_id === selectedCategory), [materialTypes, selectedCategory]);
  const tests = useMemo(() => {
    const category = categories.find((item) => item.id === selectedCategory);
    return definitions.filter((definition) => !category || definition.material_family === category.code);
  }, [categories, definitions, selectedCategory]);

  useEffect(() => {
    if (state?.success) {
      if (onSuccess) onSuccess();
      else if (redirectTo) window.setTimeout(() => router.push(redirectTo), 700);
    }
  }, [onSuccess, redirectTo, router, state]);

  return (
    <form action={action} className="space-y-5">
      <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs text-blue-900">
        Register the physical sample first, then create its test request. The request keeps the selected definition version and preserves later observations as revisions.
      </div>

      {state?.error && <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{state.error}</div>}
      {state?.success && <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">Created sample {state.sampleCode} and request {state.requestCode}. Opening the laboratory register...</div>}

      <section className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900">1. Site and material</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1"><Label htmlFor="siteId">Site *</Label><select id="siteId" name="siteId" required value={selectedSite} onChange={(event) => { setSelectedSite(event.target.value); setSelectedVisit(''); }} disabled={Boolean(initialSiteId)} className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"><option value="">Select site</option>{sites.map((site) => <option key={site.id} value={site.id}>{site.site_code} - {site.site_name}</option>)}</select>{initialSiteId && <input type="hidden" name="siteId" value={selectedSite} />}</div>
          <div className="space-y-1"><Label htmlFor="visitId">Linked visit</Label><select id="visitId" name="visitId" value={selectedVisit} onChange={(event) => setSelectedVisit(event.target.value)} disabled={Boolean(initialVisitId)} className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"><option value="">Not linked to a visit</option>{siteVisits.map((visit) => <option key={visit.id} value={visit.id}>Visit #{visit.visit_number} - {visit.visit_date}</option>)}</select>{initialVisitId && <input type="hidden" name="visitId" value={selectedVisit} />}</div>
          <div className="space-y-1"><Label htmlFor="categoryId">Material category</Label><select id="categoryId" name="categoryId" value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)} className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"><option value="">Select category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
          <div className="space-y-1"><Label htmlFor="materialTypeId">Material type</Label><select id="materialTypeId" name="materialTypeId" className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"><option value="">Select type</option>{types.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}</select></div>
          <div className="space-y-1 md:col-span-2"><Label htmlFor="materialDescription">Material description *</Label><Input id="materialDescription" name="materialDescription" required placeholder="e.g. Concrete cube sample from spillway slab" /></div>
          <div className="space-y-1"><Label htmlFor="gradeOrClass">Grade / class</Label><Input id="gradeOrClass" name="gradeOrClass" placeholder="Record only when supplied by project documents" /></div>
          <div className="space-y-1"><Label htmlFor="sourceOrManufacturer">Source / manufacturer</Label><Input id="sourceOrManufacturer" name="sourceOrManufacturer" /></div>
          <div className="space-y-1"><Label htmlFor="supplier">Supplier</Label><Input id="supplier" name="supplier" /></div>
          <div className="space-y-1"><Label htmlFor="batchLotHeat">Batch / lot / heat</Label><Input id="batchLotHeat" name="batchLotHeat" /></div>
        </div>
      </section>

      <section className="space-y-3"><h2 className="text-sm font-bold text-slate-900">2. Collection and laboratory receipt</h2><div className="grid gap-3 md:grid-cols-2"><div className="space-y-1"><Label htmlFor="samplingLocation">Sampling location</Label><Input id="samplingLocation" name="samplingLocation" /></div><div className="space-y-1"><Label htmlFor="chainage">Chainage / reference</Label><Input id="chainage" name="chainage" /></div><div className="space-y-1"><Label htmlFor="laboratory">Laboratory</Label><Input id="laboratory" name="laboratory" /></div><div className="grid grid-cols-2 gap-2"><div className="space-y-1"><Label htmlFor="quantity">Quantity</Label><Input id="quantity" name="quantity" type="number" step="any" /></div><div className="space-y-1"><Label htmlFor="quantityUnit">Unit</Label><Input id="quantityUnit" name="quantityUnit" placeholder="kg / no." /></div></div><div className="space-y-1 md:col-span-2"><Label htmlFor="conditionOnReceipt">Condition on receipt</Label><Textarea id="conditionOnReceipt" name="conditionOnReceipt" rows={2} /></div><div className="space-y-1 md:col-span-2"><Label htmlFor="preparationNotes">Preparation / curing notes</Label><Textarea id="preparationNotes" name="preparationNotes" rows={2} /></div></div></section>

      <section className="space-y-3"><h2 className="text-sm font-bold text-slate-900">3. Test request</h2><div className="space-y-1"><Label htmlFor="testDefinitionId">Test definition *</Label><select id="testDefinitionId" name="testDefinitionId" required className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"><option value="">Select a test</option>{tests.map((test) => <option key={test.id} value={test.id}>{test.catalogue_id ? `${test.catalogue_id} · ` : ''}{test.name} — {test.evidence_status || test.verification_status.replaceAll('_', ' ')}</option>)}</select><div className="flex items-center justify-between gap-2"><p className="text-xs text-slate-500">NV, NV-C and TG criteria can be recorded, but the saved result remains NOT EVALUATED until an applicable VSR or VPR criterion exists.</p><a href="/laboratory/custom/new" className="text-xs font-semibold text-blue-700 hover:underline">Other / Create Custom Test</a></div></div><div className="grid gap-3 md:grid-cols-2"><div className="space-y-1"><Label htmlFor="dueDate">Due date</Label><Input id="dueDate" name="dueDate" type="date" /></div><div className="space-y-1"><Label htmlFor="remarks">Request remarks</Label><Input id="remarks" name="remarks" /></div></div></section>

      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button type="submit" disabled={pending}>{pending ? 'Creating...' : 'Create sample and test request'}</Button></div>
    </form>
  );
}
