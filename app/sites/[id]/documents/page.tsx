import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSiteById } from '@/lib/queries/sites';
import { getDocumentsBySiteId } from '@/lib/queries/reports';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { isUuid } from '@/lib/format';
import { ArrowLeft, Paperclip } from 'lucide-react';
import { DocumentUploadModal } from './upload-modal';
import { requireAuth } from '@/lib/auth';

interface SiteDocumentsPageProps {
  params: Promise<{ id: string }>;
}

export default async function SiteDocumentsPage({ params }: SiteDocumentsPageProps) {
  const user = await requireAuth();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const site = await getSiteById(id);
  if (!site) notFound();
  const documents = await getDocumentsBySiteId(id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="icon" className="h-8 w-8 text-slate-700">
            <Link href={`/sites/${id}`}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Technical Site Documents</h1>
            <p className="text-xs text-slate-500">{site.site_name} ({site.site_code})</p>
          </div>
        </div>
        {user && user.role !== 'VIEWER' && <DocumentUploadModal siteId={id} />}
      </div>

      <div className="space-y-3">
        {documents.length === 0 ? (
          <Card className="p-8 text-center text-xs text-slate-500">No technical documents uploaded yet for this site.</Card>
        ) : (
          documents.map((d) => (
            <Card key={d.id} className="flex flex-col items-start justify-between gap-3 border-slate-200 bg-white p-4 text-xs sm:flex-row sm:items-center">
              <div className="min-w-0 space-y-1">
                <div className="font-bold text-slate-900 flex items-center gap-2">
                  <Paperclip className="h-4 w-4 text-blue-600" /> {d.title}
                </div>
                <div className="text-slate-500">Type: {d.doc_type} • File: {d.file_name} • Uploaded by {d.uploader_name || 'Officer'}</div>
                {d.description && <div className="text-slate-600 mt-1">{d.description}</div>}
              </div>
              <Button asChild size="sm" variant="outline" className="text-xs">
                <a href={d.file_url} target="_blank" rel="noreferrer">Download File</a>
              </Button>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
