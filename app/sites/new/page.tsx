'use client';

import React, { useActionState } from 'react';
import Link from 'next/link';
import { createSiteAction } from '@/app/actions/sites';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ArrowLeft, ShieldCheck, MapPin } from 'lucide-react';
import { structureTypes, siteStatuses } from '@/lib/validations';
import { formatStructureType, formatSiteStatus } from '@/lib/format';

export default function NewSitePage() {
  const [state, formAction, isPending] = useActionState(createSiteAction, null);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="icon" className="h-8 w-8 text-slate-700">
          <Link href="/sites">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Create Permanent Site Record</h1>
          <p className="text-xs text-slate-500">
            Narmada Water Resources, Water Supply & Kalpsar Department • Jamnagar
          </p>
        </div>
      </div>

      {/* Critical Domain Rule Notice */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-900 flex items-start gap-2.5">
        <ShieldCheck className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <strong className="font-semibold text-blue-950">Domain Rule: Site = Permanent Record.</strong>
          <p className="text-[11px] text-blue-800 mt-0.5">
            Create this site entry once (e.g. <em>XYZ Check Dam</em>). All future inspection visits, tests, photos, and defect updates will remain permanently linked to this record.
          </p>
        </div>
      </div>

      <Card className="border-slate-200 bg-white shadow-xs">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-bold text-slate-900">Site Information</CardTitle>
          <CardDescription className="text-xs">
            Enter technical specification and location details for the structure
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="space-y-4">
            {state?.error && (
              <Alert variant="destructive" className="py-2 text-xs">
                <AlertDescription>{state.error}</AlertDescription>
              </Alert>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="siteCode" className="text-xs font-semibold text-slate-700">
                  Site Code (Unique) *
                </Label>
                <Input
                  id="siteCode"
                  name="siteCode"
                  placeholder="e.g. JAM-CKD-005"
                  required
                  className="text-xs bg-slate-50 border-slate-300 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="structureType" className="text-xs font-semibold text-slate-700">
                  Structure Type *
                </Label>
                <select
                  id="structureType"
                  name="structureType"
                  required
                  className="w-full bg-slate-50 border border-slate-300 text-xs rounded-md px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                >
                  {structureTypes.map((type) => (
                    <option key={type} value={type}>
                      {formatStructureType(type)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="siteName" className="text-xs font-semibold text-slate-700">
                Site / Structure Name *
              </Label>
              <Input
                id="siteName"
                name="siteName"
                placeholder="e.g. Dhrol Riverbed Storage Check Dam"
                required
                className="text-xs bg-slate-50 border-slate-300"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-xs font-semibold text-slate-700">
                Description & Technical Details
              </Label>
              <Textarea
                id="description"
                name="description"
                rows={3}
                placeholder="Technical details of weir wall, spillway, RCC apron, command area, etc."
                className="text-xs bg-slate-50 border-slate-300"
              />
            </div>

            {/* Location Details */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-blue-600" /> Location & Geographic Details
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="village" className="text-xs font-medium text-slate-700">
                    Village
                  </Label>
                  <Input
                    id="village"
                    name="village"
                    placeholder="e.g. Jodiya"
                    className="text-xs bg-slate-50 border-slate-300"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="taluka" className="text-xs font-medium text-slate-700">
                    Taluka
                  </Label>
                  <Input
                    id="taluka"
                    name="taluka"
                    placeholder="e.g. Jodiya"
                    className="text-xs bg-slate-50 border-slate-300"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="district" className="text-xs font-medium text-slate-700">
                    District
                  </Label>
                  <Input
                    id="district"
                    name="district"
                    defaultValue="Jamnagar"
                    className="text-xs bg-slate-50 border-slate-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="latitude" className="text-xs font-medium text-slate-700">
                    Latitude (GPS)
                  </Label>
                  <Input
                    id="latitude"
                    name="latitude"
                    type="number"
                    step="0.000001"
                    placeholder="22.684500"
                    className="text-xs bg-slate-50 border-slate-300 font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="longitude" className="text-xs font-medium text-slate-700">
                    Longitude (GPS)
                  </Label>
                  <Input
                    id="longitude"
                    name="longitude"
                    type="number"
                    step="0.000001"
                    placeholder="70.321000"
                    className="text-xs bg-slate-50 border-slate-300 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="address" className="text-xs font-medium text-slate-700">
                  Full Site Address
                </Label>
                <Input
                  id="address"
                  name="address"
                  placeholder="e.g. Near River Bridge, Village Jodiya, Taluka Jodiya, Dist. Jamnagar"
                  className="text-xs bg-slate-50 border-slate-300"
                />
              </div>
            </div>

            {/* Status */}
            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              <Label htmlFor="status" className="text-xs font-semibold text-slate-700">
                Initial Operational Status
              </Label>
              <select
                id="status"
                name="status"
                className="w-full bg-slate-50 border border-slate-300 text-xs rounded-md px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              >
                {siteStatuses.map((st) => (
                  <option key={st} value={st}>
                    {formatSiteStatus(st)}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-4 flex justify-end gap-2">
              <Button asChild variant="outline" className="text-xs">
                <Link href="/sites">Cancel</Link>
              </Button>
              <Button type="submit" disabled={isPending} className="bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold">
                {isPending ? 'Saving Site Record...' : 'Create Site Record'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
