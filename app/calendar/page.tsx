import React from 'react';
import Link from 'next/link';
import { getMany } from '@/lib/db';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatDate, formatStructureType } from '@/lib/format';
import { Calendar as CalendarIcon, ArrowRight } from 'lucide-react';
import { requireAuth } from '@/lib/auth';

export default async function CalendarPage() {
  await requireAuth();
  const events = await getMany<{
    id: string;
    site_id: string;
    visit_number: number;
    visit_date: string;
    purpose: string;
    site_name: string;
    structure_type: string;
    village: string;
    status: string;
  }>(`
    SELECT 
      v.id,
      v.site_id,
      v.visit_number,
      v.visit_date,
      v.purpose,
      v.status,
      s.site_name,
      s.structure_type,
      s.village
    FROM site_visits v
    JOIN sites s ON v.site_id = s.id
    ORDER BY v.visit_date DESC
  `);

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-3 border-b border-[#EAEFF4] pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="text-xs font-bold text-[#5D87FF] uppercase tracking-wider">
            Field Operations Schedule
          </div>
          <h1 className="text-2xl font-extrabold text-[#2A3547] flex items-center gap-2 mt-0.5">
            <CalendarIcon className="h-6 w-6 text-[#5D87FF]" /> Site Inspection Calendar
          </h1>
          <p className="text-xs text-[#5A6A85] mt-1 font-medium">
            Chronological inspection schedule, upcoming visits, and re-inspection dates
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {events.map((ev) => (
          <Card key={ev.id} className="modernize-card overflow-hidden">
            <CardHeader className="pb-2 border-b border-[#EAEFF4]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold bg-[#ECF2FF] text-[#5D87FF] px-2.5 py-0.5 rounded-full border border-[#5D87FF]/20">
                  Visit #{ev.visit_number}
                </span>
                <span className="font-bold text-[#2A3547]">{formatDate(ev.visit_date)}</span>
              </div>
              <CardTitle className="text-base font-bold text-[#2A3547] mt-1 line-clamp-1">{ev.site_name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs pt-3">
              <div className="text-[#5A6A85] font-medium">
                <span className="font-bold text-[#2A3547]">Structure:</span> {formatStructureType(ev.structure_type)} • Location: {ev.village || 'Location not specified'}
              </div>
              {ev.purpose && (
                <div className="text-[#5A6A85] line-clamp-2 bg-[#F8FAFC] p-2.5 rounded-xl border border-[#EAEFF4]">
                  {ev.purpose}
                </div>
              )}
              <Button asChild size="sm" variant="outline" className="w-full text-xs font-bold rounded-xl border-[#EAEFF4] text-[#5D87FF]">
                <Link href={`/sites/${ev.site_id}/visits/${ev.id}`}>
                  Open Inspection Visit Details <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
