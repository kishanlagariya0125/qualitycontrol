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
  description?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  accuracyMeters?: number | null;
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
  const area = locality && pincode ? `${locality} - ${pincode}` : locality || pincode;
  return clean(data.address) || area || 'Not available';
}

function formatDateTime(value: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZoneName: 'shortOffset',
  }).format(value).replace(', ', ' ');
}

function formatGps(data: PhotoStampData) {
  if (data.latitude == null || data.longitude == null) return 'Not available';
  return `${data.latitude.toFixed(6)}, ${data.longitude.toFixed(6)}`;
}

function formatAccuracy(data: PhotoStampData) {
  if (data.accuracyMeters == null || data.locationSource !== 'CURRENT_LOCATION') return null;
  if (data.accuracyMeters >= 1000) return `approximately ${(data.accuracyMeters / 1000).toFixed(1)} km`;
  return `approximately ${Math.round(data.accuracyMeters)} m`;
}

function shorten(value: string | null | undefined, maxLength: number) {
  const cleaned = clean(value) || 'Not provided';
  return cleaned.length > maxLength ? `${cleaned.slice(0, maxLength - 3)}...` : cleaned;
}

export async function createGeoStampedImage(input: Buffer, data: PhotoStampData) {
  const image = sharp(input).rotate();
  const metadata = await image.metadata();
  const width = Math.max(320, metadata.width || 1200);
  const panelHeight = Math.min(340, Math.max(230, Math.round(width * 0.25)));
  const horizontalPadding = Math.max(20, Math.round(width * 0.028));
  const titleSize = Math.max(16, Math.min(30, Math.round(width * 0.025)));
  const textSize = Math.max(12, Math.min(19, Math.round(width * 0.016)));
  const labelSize = Math.max(11, Math.min(17, Math.round(textSize * 0.82)));
  const lineHeight = Math.max(22, Math.round(textSize * 1.55));
  const dateTime = formatDateTime(data.capturedAt);
  const gps = formatGps(data);
  const accuracy = formatAccuracy(data);
  const rows = [
    ['SITE / VISIT', `${shorten(data.siteName, 70)}  |  Visit #${data.visitNumber}`],
    ['DESCRIPTION', shorten(data.description, 100)],
    ['FULL ADDRESS', shorten(formatLocation(data), 130)],
    ['GPS LOCATION', accuracy ? `${gps}  (${accuracy})` : gps],
    ['DATE & TIME', `${dateTime}  (IST)`],
    ['CAPTURED BY', `${shorten(data.officerName, 60)}  |  Source: ${formatSource(data.locationSource)}`],
  ];
  const titleY = horizontalPadding + titleSize;
  const subtitleY = titleY + Math.round(titleSize * 1.65);
  const rowsStart = subtitleY + Math.round(textSize * 1.8);
  const rowText = rows.map(([label, value], index) => {
    const y = rowsStart + index * lineHeight;
    const labelWidth = Math.max(95, Math.round(width * 0.14));
    return `<text x="${horizontalPadding}" y="${y}" font-family="QCRoboto" font-size="${labelSize}px" font-weight="normal" fill="#93c5fd">${escapeXml(label)}</text><text x="${horizontalPadding + labelWidth}" y="${y}" font-family="QCRoboto" font-size="${textSize}px" font-weight="normal" fill="#ffffff">${escapeXml(value)}</text>`;
  }).join('');
  const dividerY = titleY + Math.round(titleSize * 0.7);
  const overlay = Buffer.from(`<svg width="${width}" height="${panelHeight}"><defs><style>@font-face{font-family:'QCRoboto';src:url(data:font/ttf;base64,${stampFontBase64}) format('truetype');font-weight:400;font-style:normal;}</style></defs><rect width="100%" height="100%" fill="#071426" fill-opacity="0.92"/><rect x="0" y="0" width="${Math.max(6, Math.round(width * 0.008))}" height="100%" fill="#3b82f6"/><text x="${horizontalPadding}" y="${titleY}" font-family="QCRoboto" font-size="${titleSize}px" font-weight="normal" fill="#ffffff">QUALITY CONTROL SITE INSPECTION</text><line x1="${horizontalPadding}" y1="${dividerY}" x2="${width - horizontalPadding}" y2="${dividerY}" stroke="#60a5fa" stroke-opacity="0.55" stroke-width="2"/>${rowText}</svg>`);

  return image
    .composite([{ input: overlay, gravity: 'south' }])
    .jpeg({ quality: 90, mozjpeg: true })
    .toBuffer();
}
