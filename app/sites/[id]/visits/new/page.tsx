'use client';

import React, { useActionState, use } from 'react';
import Link from 'next/link';
import { createVisitAction } from '@/app/actions/visits';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ArrowLeft } from 'lucide-react';
import { visitStatuses } from '@/lib/validations';
import { formatVisitStatus } from '@/lib/format';

interface NewVisitPageProps {
  params: Promise<{ id: string }>;
}

export default function NewVisitPage({ params }: NewVisitPageProps) {
  const { id: siteId } = use(params);
  const actionWithSiteId = createVisitAction.bind(null, siteId);
  const [state, formAction, isPending] = useActionState(actionWithSiteId, null);

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="icon" className="h-8 w-8 text-slate-700">
          <Link href={`/sites/${siteId}`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Record New Site Visit</h1>
          <p className="text-xs text-slate-500">
            Narmada Water Resources, Water Supply & Kalpsar Department
          </p>
        </div>
      </div>

      <Card className="border-slate-200 bg-white shadow-xs">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-bold text-slate-900">Visit & Inspection Details</CardTitle>
          <CardDescription className="text-xs">
            The visit number will be automatically generated (Visit #1, Visit #2...) for this site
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
                <Label htmlFor="visitDate" className="text-xs font-semibold text-slate-700">
                  Visit Date *
                </Label>
                <Input
                  id="visitDate"
                  name="visitDate"
                  type="date"
                  defaultValue={today}
                  required
                  className="text-xs bg-slate-50 border-slate-300"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="visitTime" className="text-xs font-semibold text-slate-700">
                  Visit Time
                </Label>
                <Input
                  id="visitTime"
                  name="visitTime"
                  type="time"
                  defaultValue="10:30"
                  className="text-xs bg-slate-50 border-slate-300"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="purpose" className="text-xs font-semibold text-slate-700">
                Inspection Purpose / Objective
              </Label>
              <Input
                id="purpose"
                name="purpose"
                placeholder="e.g. Pre-Monsoon Quality Check & Foundation Inspection"
                className="text-xs bg-slate-50 border-slate-300"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="workStage" className="text-xs font-semibold text-slate-700">
                Current Work Stage
              </Label>
              <Input
                id="workStage"
                name="workStage"
                placeholder="e.g. Body Wall Concreting / Lining Placement"
                className="text-xs bg-slate-50 border-slate-300"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="generalObservation" className="text-xs font-semibold text-slate-700">
                General Field Observation
              </Label>
              <Textarea
                id="generalObservation"
                name="generalObservation"
                rows={3}
                placeholder="Record overall site conditions, progress, work quality, weather..."
                className="text-xs bg-slate-50 border-slate-300"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="qualityObservation" className="text-xs font-semibold text-slate-700">
                Quality & Material Observation
              </Label>
              <Textarea
                id="qualityObservation"
                name="qualityObservation"
                rows={3}
                placeholder="Record concrete compaction, curing, slump test, rebar spacing, joint sealant observations..."
                className="text-xs bg-slate-50 border-slate-300"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="recommendations" className="text-xs font-semibold text-slate-700">
                Officer Recommendations & Directives
              </Label>
              <Textarea
                id="recommendations"
                name="recommendations"
                rows={2}
                placeholder="Directives for contractor or site engineer..."
                className="text-xs bg-slate-50 border-slate-300"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div className="space-y-1.5">
                <Label htmlFor="nextInspectionDate" className="text-xs font-semibold text-slate-700">
                  Next Scheduled Inspection Date
                </Label>
                <Input
                  id="nextInspectionDate"
                  name="nextInspectionDate"
                  type="date"
                  className="text-xs bg-slate-50 border-slate-300"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="status" className="text-xs font-semibold text-slate-700">
                  Visit Status
                </Label>
                <select
                  id="status"
                  name="status"
                  className="w-full bg-slate-50 border border-slate-300 text-xs rounded-md px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                >
                  {visitStatuses.map((st) => (
                    <option key={st} value={st}>
                      {formatVisitStatus(st)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-4 flex justify-end gap-2">
              <Button asChild variant="outline" className="text-xs">
                <Link href={`/sites/${siteId}`}>Cancel</Link>
              </Button>
              <Button type="submit" disabled={isPending} className="bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold">
                {isPending ? 'Generating Visit Record...' : 'Record Visit & Open Checklist'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
