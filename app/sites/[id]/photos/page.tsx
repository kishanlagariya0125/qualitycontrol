import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getSiteById } from '@/lib/queries/sites';
import { getPhotos } from '@/lib/queries/photos';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowLeft, Filter } from 'lucide-react';
import { photoCategories } from '@/lib/validations';
import { formatPhotoCategory, formatDate } from '@/lib/format';
import { PhotoCategory } from '@/lib/types';
import { isUuid } from '@/lib/format';
import { requireAuth } from '@/lib/auth';

interface SitePhotosPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ category?: string }>;
}

export default async function SitePhotosPage({ params, searchParams }: SitePhotosPageProps) {
  await requireAuth();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { category } = await searchParams;
  const selectedCategory = photoCategories.includes(category as PhotoCategory) ? category as PhotoCategory : 'ALL';

  const site = await getSiteById(id);
  if (!site) notFound();

  const photos = await getPhotos({ siteId: id, category: selectedCategory, limit: 100 });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="icon" className="h-8 w-8 text-slate-700">
            <Link href={`/sites/${id}`}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Site Photo Gallery</h1>
            <p className="text-xs text-slate-500">{site.site_name} ({site.site_code})</p>
          </div>
        </div>

        {/* Category Filter */}
        <form method="GET" className="flex w-full items-center gap-2 sm:w-auto">
          <select
            name="category"
            defaultValue={selectedCategory}
            className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 sm:flex-none"
          >
            <option value="ALL">All Categories</option>
            {photoCategories.map((cat) => (
              <option key={cat} value={cat}>{formatPhotoCategory(cat)}</option>
            ))}
          </select>
          <Button type="submit" size="sm" variant="outline" className="text-xs">
            <Filter className="h-3.5 w-3.5 mr-1" /> Filter
          </Button>
        </form>
      </div>

      {photos.length === 0 ? (
        <Card className="p-12 text-center text-xs text-slate-500">
          No inspection photos uploaded for the selected category.
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {photos.map((p) => (
            <Card key={p.id} className="border-slate-200 bg-white overflow-hidden group">
              <div className="aspect-square bg-slate-100 relative">
                <Image fill src={p.file_url} unoptimized alt={p.description || 'Site Photo'} className="w-full h-full object-cover group-hover:scale-105 transition-transform" sizes="(max-width: 768px) 50vw, 25vw" />
                <span className="absolute top-2 left-2 bg-slate-900/80 text-white text-[10px] px-2 py-0.5 rounded font-medium">
                  {formatPhotoCategory(p.category)}
                </span>
                {p.visit_number && (
                  <span className="absolute bottom-2 right-2 bg-blue-900/90 text-blue-200 text-[10px] px-2 py-0.5 rounded font-bold font-mono">
                    Visit #{p.visit_number}
                  </span>
                )}
                {p.original_url && (
                  <a href={p.original_url} target="_blank" rel="noreferrer" className="absolute bottom-2 left-2 rounded bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-white">
                    Original
                  </a>
                )}
              </div>
              <CardContent className="p-3 space-y-1 text-xs">
                <div className="font-semibold text-slate-900 truncate">{p.file_name || 'Photo'}</div>
                <div className="text-slate-500 line-clamp-2">{p.description || 'No caption'}</div>
                <div className="text-[10px] text-slate-400 pt-1">{formatDate(p.captured_at || p.created_at)}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
