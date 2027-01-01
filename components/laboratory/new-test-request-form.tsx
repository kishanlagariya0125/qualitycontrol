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
  const [selectedDefinitionId, setSelectedDefinitionId] = useState('');
  const [selectedDefinitionIds, setSelectedDefinitionIds] = useState<string[]>([]);
  const [methodCodes, setMethodCodes] = useState<Record<string, string>>({});
  const [testSearch, setTestSearch] = useState('');
  const router = useRouter();
  const [state, action, pending] = useActionState(
    async (_previous: Awaited<ReturnType<typeof createLabTestRequestAction>> | null, formData: FormData) => createLabTestRequestAction(formData),
    null
  );

  const siteVisits = useMemo(() => visits.filter((visit) => !selectedSite || visit.site_id === selectedSite), [visits, selectedSite]);
  const types = useMemo(() => materialTypes.filter((type) => !selectedCategory || type.category_id === selectedCategory), [materialTypes, selectedCategory]);
  const tests = useMemo(() => {
    const category = categories.find((item) => item.id === selectedCategory);
    const normalizedSearch = testSearch.trim().toLowerCase();
    return definitions.filter((definition) => (!category || definition.material_family === category.code)
      && (!normalizedSearch || `${definition.name} ${definition.book_group_name || ''} ${definition.material_family || ''}`.toLowerCase().includes(normalizedSearch)));
  }, [categories, definitions, selectedCategory, testSearch]);
  const selectedDefinition = useMemo(() => definitions.find((definition) => definition.id === selectedDefinitionId), [definitions, selectedDefinitionId]);
  const selectedDefinitions = useMemo(() => definitions.filter((definition) => selectedDefinitionIds.includes(definition.id)), [definitions, selectedDefinitionIds]);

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
          <div className="space-y-1"><Label htmlFor="categoryId">Material family / category</Label><select id="categoryId" name="categoryId" value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)} className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"><option value="">All material families</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><p className="text-[11px] text-slate-500">Leave this as “All material families” to see every handbook test.</p></div>
          <div className="space-y-1"><Label htmlFor="materialTypeId">Material type</Label><select id="materialTypeId" name="materialTypeId" className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"><option value="">Select type</option>{types.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}</select></div>
          <div className="space-y-1 md:col-span-2"><Label htmlFor="materialDescription">Material description *</Label><Input id="materialDescription" name="materialDescription" required placeholder="e.g. Concrete cube sample from spillway slab" /></div>
          <div className="space-y-1"><Label htmlFor="gradeOrClass">Grade / class</Label><Input id="gradeOrClass" name="gradeOrClass" placeholder="Record only when supplied by project documents" /></div>
          <div className="space-y-1"><Label htmlFor="sourceOrManufacturer">Source / manufacturer</Label><Input id="sourceOrManufacturer" name="sourceOrManufacturer" /></div>
          <div className="space-y-1"><Label htmlFor="supplier">Supplier</Label><Input id="supplier" name="supplier" /></div>
          <div className="space-y-1"><Label htmlFor="batchLotHeat">Batch / lot / heat</Label><Input id="batchLotHeat" name="batchLotHeat" /></div>
        </div>
      </section>

      <section className="space-y-3"><h2 className="text-sm font-bold text-slate-900">2. Collection and laboratory receipt</h2><div className="grid gap-3 md:grid-cols-2"><div className="space-y-1"><Label htmlFor="samplingLocation">Sampling location</Label><Input id="samplingLocation" name="samplingLocation" /></div><div className="space-y-1"><Label htmlFor="chainage">Chainage / reference</Label><Input id="chainage" name="chainage" /></div><div className="space-y-1"><Label htmlFor="laboratory">Laboratory</Label><Input id="laboratory" name="laboratory" /></div><div className="grid grid-cols-2 gap-2"><div className="space-y-1"><Label htmlFor="quantity">Quantity</Label><Input id="quantity" name="quantity" type="number" step="any" /></div><div className="space-y-1"><Label htmlFor="quantityUnit">Unit</Label><Input id="quantityUnit" name="quantityUnit" placeholder="kg / no." /></div></div><div className="space-y-1 md:col-span-2"><Label htmlFor="conditionOnReceipt">Condition on receipt</Label><Textarea id="conditionOnReceipt" name="conditionOnReceipt" rows={2} /></div><div className="space-y-1 md:col-span-2"><Label htmlFor="preparationNotes">Preparation / curing notes</Label><Textarea id="preparationNotes" name="preparationNotes" rows={2} /></div></div></section>

      <section className="space-y-3"><h2 className="text-sm font-bold text-slate-900">3. Test request</h2><div className="space-y-1"><Label htmlFor="testDefinitionId">Test definition *</Label><select id="testDefinitionId" name="testDefinitionId" required value={selectedDefinitionId} onChange={(event) => setSelectedDefinitionId(event.target.value)} className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"><option value="">Select a test</option>{tests.map((test) => <option key={test.id} value={test.id}>{test.book_group_name ? `${test.book_group_name} · ` : ''}{test.name}</option>)}</select><div className="flex items-center justify-between gap-2"><p className="text-xs text-slate-500">The selected book workflow will display its methods, observations, calculations, and report fields on the request page.</p><a href="/laboratory/custom/new" className="text-xs font-semibold text-blue-700 hover:underline">Other / Create Custom Test</a></div></div>{selectedDefinition?.book_methods?.length ? <div className="space-y-1"><Label htmlFor="methodCode">Method / sub-test *</Label><select id="methodCode" name="methodCode" required className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"><option value="">Select the book method</option>{selectedDefinition.book_methods.map((method) => <option key={method.code} value={method.code}>{method.name}</option>)}</select></div> : null}{selectedDefinition?.book_parameters?.length ? <div className="rounded-lg border border-blue-100 bg-blue-50 p-3"><p className="text-xs font-bold uppercase tracking-wide text-blue-900">Automatic book-defined fields</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{selectedDefinition.book_parameters.map((parameter) => <div key={parameter.code} className="rounded border border-blue-100 bg-white px-3 py-2 text-xs"><span className="font-semibold text-slate-900">{parameter.name}</span>{parameter.referenceUnit ? <span className="ml-1 text-slate-500">({parameter.referenceUnit})</span> : null}<p className="mt-1 text-slate-500">Entered after request creation; calculation is system-controlled.</p></div>)}</div></div> : null}<div className="grid gap-3 md:grid-cols-2"><div className="space-y-1"><Label htmlFor="dueDate">Due date</Label><Input id="dueDate" name="dueDate" type="date" /></div><div className="space-y-1"><Label htmlFor="remarks">Request remarks</Label><Input id="remarks" name="remarks" /></div></div></section>

      <input type="hidden" name="testDefinitionIdsJson" value={JSON.stringify(selectedDefinitionIds.length ? selectedDefinitionIds : (selectedDefinitionId ? [selectedDefinitionId] : []))} />
      <input type="hidden" name="methodCodesJson" value={JSON.stringify(methodCodes)} />
      <section className="space-y-3 rounded-lg border border-indigo-100 bg-indigo-50 p-3">
        <h2 className="text-sm font-bold text-indigo-950">All handbook tests for this sample</h2>
        <p className="text-xs text-indigo-800">The visit is overall. Use this searchable list to add multiple tests; create another sample under the same visit when the material is different.</p>
        <Input value={testSearch} onChange={(event) => setTestSearch(event.target.value)} placeholder="Search sieve, cement, soil, concrete, bitumen..." className="bg-white" />
        <div className="max-h-64 overflow-y-auto rounded border border-indigo-100 bg-white p-2"><div className="grid gap-2 sm:grid-cols-2">{tests.map((test) => <label key={test.id} className="flex items-start gap-2 rounded border border-slate-100 p-2 text-xs"><input type="checkbox" checked={selectedDefinitionIds.includes(test.id)} onChange={(event) => { if (event.target.checked) setSelectedDefinitionId(test.id); setSelectedDefinitionIds((current) => event.target.checked ? [...current.filter((id) => id !== test.id), test.id] : current.filter((id) => id !== test.id)); }} /><span><strong>{test.name}</strong><br /><span className="text-slate-500">{test.book_group_name || test.material_family}</span></span></label>)}</div></div>
        <p className="text-xs font-semibold text-indigo-900">Selected tests: {selectedDefinitionIds.length}</p>
      </section>
      <section className="space-y-3 rounded-lg border border-indigo-100 bg-indigo-50 p-3">
        <h2 className="text-sm font-bold text-indigo-950">Add more tests to this same sample</h2>
        <p className="text-xs text-indigo-800">The sample can contain multiple handbook tests and the visit report will combine them.</p>
        <div className="grid gap-2 sm:grid-cols-2">{tests.map((test) => <label key={test.id} className="flex items-start gap-2 rounded border border-indigo-100 bg-white p-2 text-xs"><input type="checkbox" checked={selectedDefinitionIds.includes(test.id)} onChange={(event) => { if (event.target.checked) setSelectedDefinitionId(test.id); setSelectedDefinitionIds((current) => event.target.checked ? [...current.filter((id) => id !== test.id), test.id] : current.filter((id) => id !== test.id)); }} /><span><strong>{test.name}</strong><br /><span className="text-slate-500">{test.book_group_name || test.material_family}</span></span></label>)}</div>
        {selectedDefinitions.map((definition) => definition.book_methods?.length ? <Label key={definition.id} className="block text-xs">{definition.name} method<select className="mt-1 h-9 w-full rounded border bg-white px-2" value={methodCodes[definition.id] || ''} onChange={(event) => setMethodCodes((current) => ({ ...current, [definition.id]: event.target.value }))}><option value="">Select method</option>{definition.book_methods.map((method) => <option key={method.code} value={method.code}>{method.name}</option>)}</select></Label> : null)}
      </section>
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button type="submit" disabled={pending}>{pending ? 'Creating...' : 'Create sample and test request'}</Button></div>
    </form>
  );
}
