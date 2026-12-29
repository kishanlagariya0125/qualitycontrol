'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate, formatPhotoCategory } from '@/lib/format';
import type { PhotoCategory } from '@/lib/types';

export interface PhotoGalleryItem {
  id: string;
  file_url: string;
  original_url?: string | null;
  file_name: string | null;
  category: PhotoCategory;
  description: string | null;
  captured_at?: string | null;
  created_at?: string;
  visit_number?: number | null;
}

interface PhotoGalleryProps {
  photos: PhotoGalleryItem[];
  compact?: boolean;
}

export function PhotoGallery({ photos, compact = false }: PhotoGalleryProps) {
  const [selected, setSelected] = useState<PhotoGalleryItem | null>(null);
  const [variant, setVariant] = useState<'stamped' | 'original'>('stamped');

  const closeViewer = () => setSelected(null);

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeViewer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected]);

  if (photos.length === 0) return null;

  const activeUrl = selected && variant === 'original' && selected.original_url
    ? selected.original_url
    : selected?.file_url;

  return (
    <>
      <div className={`grid grid-cols-2 gap-4 ${compact ? 'sm:grid-cols-3' : 'sm:grid-cols-3 md:grid-cols-4'}`}>
        {photos.map((photo) => (
          <div key={photo.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
            <button
              type="button"
              className="group relative block aspect-square w-full bg-slate-100 text-left"
              onClick={() => { setSelected(photo); setVariant('stamped'); }}
              aria-label={`View ${photo.file_name || 'inspection photo'}`}
            >
              <Image fill src={photo.file_url} unoptimized alt={photo.description || 'Stamped inspection photo'} className="object-cover transition-transform group-hover:scale-105" sizes="(max-width: 768px) 50vw, 25vw" />
              <span className="absolute left-2 top-2 rounded bg-blue-900/85 px-2 py-0.5 text-[10px] font-semibold text-white">Stamped</span>
              {photo.visit_number && <span className="absolute bottom-2 right-2 rounded bg-slate-900/85 px-2 py-0.5 text-[10px] font-bold text-white">Visit #{photo.visit_number}</span>}
            </button>
            <div className="space-y-1 p-3 text-xs">
              <div className="truncate font-semibold text-slate-900">{photo.file_name || 'Photo'}</div>
              <div className="line-clamp-2 text-slate-500">{photo.description || 'No caption'}</div>
              <div className="pt-1 text-[10px] text-slate-400">{formatDate(photo.captured_at || photo.created_at || null)} · {formatPhotoCategory(photo.category)}</div>
              <button type="button" className="pt-1 text-[11px] font-semibold text-blue-700 hover:text-blue-900" onClick={() => { setSelected(photo); setVariant('stamped'); }}>
                View stamped photo
              </button>
            </div>
          </div>
        ))}
      </div>

      {selected && activeUrl && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-3 sm:p-6" onClick={closeViewer}>
          <div className="flex max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl" role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-slate-900">{selected.file_name || 'Inspection photo'}</div>
                <div className="text-[11px] text-slate-500">{variant === 'original' ? 'Source photo' : 'Stamped photo'} · {formatPhotoCategory(selected.category)}</div>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={closeViewer}>
                <X className="mr-1 h-4 w-4" /> Close
              </Button>
            </div>

            <div className="relative min-h-0 flex-1 overflow-auto bg-slate-950 p-3 sm:p-6">
              <div className="relative mx-auto h-[58vh] min-h-[260px] w-full">
                <Image fill src={activeUrl} unoptimized alt={variant === 'original' ? 'Source inspection photo' : 'Stamped inspection photo'} className="object-contain" sizes="(max-width: 768px) 100vw, 900px" />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3">
              <div className="flex gap-2">
                <Button type="button" size="sm" variant={variant === 'stamped' ? 'default' : 'outline'} onClick={() => setVariant('stamped')}>Stamped Photo</Button>
                {selected.original_url && <Button type="button" size="sm" variant={variant === 'original' ? 'default' : 'outline'} onClick={() => setVariant('original')}>Source Photo</Button>}
              </div>
              <Button type="button" size="sm" variant="outline" onClick={closeViewer}>Cancel</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
