import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { searchLocations } from '@/lib/geocoding';

export async function GET(request: Request) {
  await requireAuth();
  const query = new URL(request.url).searchParams.get('q')?.trim() || '';

  if (query.length < 3) {
    return NextResponse.json({ error: 'Enter at least 3 characters to search.' }, { status: 400 });
  }

  try {
    return NextResponse.json({ results: await searchLocations(query) });
  } catch (error) {
    console.error('Location search error:', error);
    return NextResponse.json({ error: 'Location search is temporarily unavailable.' }, { status: 502 });
  }
}
