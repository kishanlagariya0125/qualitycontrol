import React from 'react';
import { getAllReports } from '@/lib/queries/reports';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatDate, formatStructureType } from '@/lib/format';
import { FileText, FileDown } from 'lucide-react';
import { requireAuth } from '@/lib/auth';

export default async function ReportsPage() {
  await requireAuth();
  const reports = await getAllReports();

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-3 border-b border-[#EAEFF4] pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="text-xs font-bold text-[#5D87FF] uppercase tracking-wider">
            Official Quality Audit Archive
          </div>
          <h1 className="text-2xl font-extrabold text-[#2A3547] flex items-center gap-2 mt-0.5">
            <FileText className="h-6 w-6 text-[#5D87FF]" /> PDF Inspection Reports Archive
          </h1>
          <p className="text-xs text-[#5A6A85] mt-1 font-medium">
            Narmada Water Resources, Water Supply & Kalpsar Department • Jamnagar Sub-Division
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {reports.length === 0 ? (
          <Card className="modernize-card p-12 text-center text-xs text-[#5A6A85]">
            No division PDF inspection reports generated yet.
          </Card>
        ) : (
          reports.map((r) => (
            <Card key={r.id} className="modernize-card p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[#5D87FF] bg-[#ECF2FF] px-2.5 py-0.5 rounded-full border border-[#5D87FF]/20">
                    {r.site_code}
                  </span>
                  <span className="bg-[#EBF3FE] text-[#539BFF] px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                    {formatStructureType(r.structure_type)}
                  </span>
                  <span className="text-[#7C8FAC]">•</span>
                  <span className="text-[#5A6A85] font-medium">{formatDate(r.generated_at)}</span>
                </div>
                <div className="font-bold text-[#2A3547] text-sm">{r.title}</div>
                <div className="text-[#5A6A85]">Site: {r.site_name} • Officer: {r.generator_name || 'QC Officer'}</div>
              </div>
              <Button asChild size="sm" variant="outline" className="text-xs shrink-0 rounded-xl border-[#EAEFF4] font-bold text-[#5D87FF]">
                <a href={r.file_url || '#'} target="_blank" rel="noreferrer">
                  <FileDown className="h-4 w-4 mr-1 text-[#5D87FF]" /> Download PDF Report
                </a>
              </Button>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
