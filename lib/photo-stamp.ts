import 'server-only';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { PhotoLocationSource } from '@/lib/types';

const stampFontBase64 = readFileSync(join(process.cwd(), 'assets/fonts/Roboto-Regular.ttf')).toString('base64');

interface PhotoStampData {
  siteName: string;
  visitNumber: number;
  village?: string | null;
  taluka?: string | null;
  district?: string | null;
  state?: string | null;
  pincode?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  capturedAt: Date;
  officerName: string;
  locationSource: PhotoLocationSource;
}

function escapeXml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function clean(value: string | null | undefined) {
  return value?.trim() || null;
}

function formatSource(source: PhotoLocationSource) {
  switch (source) {
    case 'CURRENT_LOCATION': return 'Current location';
    case 'SEARCH': return 'Search';
    case 'MAP_ADJUSTED': return 'Map adjusted';
    case 'UNAVAILABLE': return 'Unavailable';
    default: return 'Legacy';
  }
}

function formatLocation(data: PhotoStampData) {
  const parts = [data.village, data.taluka, data.district, data.state].map(clean).filter(Boolean) as string[];
  const locality = parts.join(', ');
  const pincode = clean(data.pincode);
  if (locality && pincode) return `${locality} - ${pincode}`;
  return locality || pincode || clean(data.address) || 'Not available';
}

function formatDateTime(value: Date) {
  const date = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(value);
  const time = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(value);
  return { date, time };
}

function formatGps(data: PhotoStampData) {
  if (data.latitude == null || data.longitude == null) return 'Not available';
  return `${data.latitude.toFixed(6)}, ${data.longitude.toFixed(6)}`;
}

export async function createGeoStampedImage(input: Buffer, data: PhotoStampData) {
  const image = sharp(input).rotate();
  const metadata = await image.metadata();
  const width = Math.max(320, metadata.width || 1200);
  const panelHeight = Math.min(176, Math.max(126, Math.round(width * 0.14)));
  const horizontalPadding = Math.max(16, Math.round(width * 0.018));
  const titleSize = Math.max(13, Math.round(width * 0.018));
  const textSize = Math.max(11, Math.round(width * 0.014));
  const lineHeight = Math.max(18, Math.round(textSize * 1.35));
  const { date, time } = formatDateTime(data.capturedAt);
  const lines = [
    'QUALITY CONTROL SITE INSPECTION',
    `Site: ${data.siteName} | Visit: #${data.visitNumber}`,
    `Location: ${formatLocation(data)}`,
    `GPS: ${formatGps(data)}`,
    `Date: ${date} | Time: ${time} | Captured by: ${data.officerName}`,
    `Source: ${formatSource(data.locationSource)}`,
  ];
  const textStart = Math.max(26, Math.round(panelHeight * 0.2));
  const text = lines.map((line, index) => {
    const size = index === 0 ? titleSize : textSize;
    const y = textStart + index * lineHeight;
    return `<text x="${horizontalPadding}" y="${y}" fill="#ffffff" font-family="QCRoboto" font-size="${size}px" font-weight="normal">${escapeXml(line)}</text>`;
  }).join('');
  const overlay = Buffer.from(`<svg width="${width}" height="${panelHeight}"><defs><style>@font-face{font-family:'QCRoboto';src:url(data:font/ttf;base64,${stampFontBase64}) format('truetype');font-weight:400;font-style:normal;}</style></defs><rect width="100%" height="100%" rx="12" fill="#0f172a" fill-opacity="0.84"/>${text}</svg>`);

  return image
    .composite([{ input: overlay, gravity: 'south' }])
    .jpeg({ quality: 90, mozjpeg: true })
    .toBuffer();
}
