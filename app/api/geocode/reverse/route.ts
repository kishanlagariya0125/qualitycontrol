import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { reverseGeocode } from '@/lib/geocoding';

export async function GET(request: Request) {
  await requireAuth();
  const params = new URL(request.url).searchParams;
  const latitude = Number.parseFloat(params.get('lat') || '');
  const longitude = Number.parseFloat(params.get('lon') || '');

  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return NextResponse.json({ error: 'Valid latitude and longitude are required.' }, { status: 400 });
  }

  try {
    return NextResponse.json({ result: await reverseGeocode(latitude, longitude) });
  } catch (error) {
    console.error('Reverse geocoding error:', error);
    return NextResponse.json({ error: 'Address lookup is temporarily unavailable.' }, { status: 502 });
  }
}
