import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSiteById } from '@/lib/queries/sites';
import { updateSiteAction } from '@/app/actions/sites';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft } from 'lucide-react';
import { structureTypes, siteStatuses } from '@/lib/validations';
import { formatStructureType, formatSiteStatus } from '@/lib/format';
import { isUuid } from '@/lib/format';
import { requireRole } from '@/lib/auth';

interface EditSitePageProps {
  params: Promise<{ id: string }>;
}

export default async function EditSitePage({ params }: EditSitePageProps) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  await requireRole(['ADMIN', 'OFFICER']);
  const site = await getSiteById(id);
  if (!site) notFound();

  async function handleUpdateSite(formData: FormData) {
    'use server';
    await updateSiteAction(id, null, formData);
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="icon" className="h-8 w-8 text-slate-700">
          <Link href={`/sites/${id}`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Edit Permanent Site Details</h1>
          <p className="text-xs text-slate-500">{site.site_name} ({site.site_code})</p>
        </div>
      </div>

      <Card className="border-slate-200 bg-white shadow-xs">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-bold text-slate-900">Modify Technical & Location Fields</CardTitle>
          <CardDescription className="text-xs">
            Site Code cannot be changed to maintain permanent database keys
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handleUpdateSite} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Site Code (Permanent)</Label>
                <Input value={site.site_code} disabled className="text-xs bg-slate-100 font-mono" />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="structureType" className="text-xs font-semibold text-slate-700">Structure Type *</Label>
                <select
                  id="structureType"
                  name="structureType"
                  defaultValue={site.structure_type}
                  required
                  className="w-full bg-slate-50 border border-slate-300 text-xs rounded-md px-3 py-2 text-slate-900"
                >
                  {structureTypes.map((type) => (
                    <option key={type} value={type}>{formatStructureType(type)}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="siteName" className="text-xs font-semibold text-slate-700">Site Name *</Label>
              <Input id="siteName" name="siteName" defaultValue={site.site_name} required className="text-xs bg-slate-50" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-xs font-semibold text-slate-700">Description</Label>
              <Textarea id="description" name="description" defaultValue={site.description || ''} rows={3} className="text-xs bg-slate-50" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="village" className="text-xs font-medium text-slate-700">Village</Label>
                <Input id="village" name="village" defaultValue={site.village || ''} className="text-xs bg-slate-50" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="taluka" className="text-xs font-medium text-slate-700">Taluka</Label>
                <Input id="taluka" name="taluka" defaultValue={site.taluka || ''} className="text-xs bg-slate-50" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="district" className="text-xs font-medium text-slate-700">District</Label>
                <Input id="district" name="district" defaultValue={site.district || 'Jamnagar'} className="text-xs bg-slate-50" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="latitude" className="text-xs font-medium text-slate-700">Latitude</Label>
                <Input id="latitude" name="latitude" type="number" step="0.000001" defaultValue={site.latitude || ''} className="text-xs bg-slate-50 font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="longitude" className="text-xs font-medium text-slate-700">Longitude</Label>
                <Input id="longitude" name="longitude" type="number" step="0.000001" defaultValue={site.longitude || ''} className="text-xs bg-slate-50 font-mono" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="status" className="text-xs font-semibold text-slate-700">Status</Label>
              <select
                id="status"
                name="status"
                defaultValue={site.status}
                className="w-full bg-slate-50 border border-slate-300 text-xs rounded-md px-3 py-2 text-slate-900"
              >
                {siteStatuses.map((st) => (
                  <option key={st} value={st}>{formatSiteStatus(st)}</option>
                ))}
              </select>
            </div>

            <div className="pt-4 flex justify-end gap-2">
              <Button asChild variant="outline" className="text-xs">
                <Link href={`/sites/${id}`}>Cancel</Link>
              </Button>
              <Button type="submit" className="bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold">
                Save Site Changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
