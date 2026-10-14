// Format helpers for the QC application
import { format, formatDistanceToNow, parseISO, isValid } from 'date-fns';

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '—';
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(d)) return '—';
  return format(d, 'dd MMM yyyy');
}

export function isUuid(value: string): boolean {
  // PostgreSQL accepts UUID-shaped values that do not set RFC version bits
  // (the seeded identifiers use this form), so validate the database shape.
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function getErrorCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return '—';
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(d)) return '—';
  return format(d, 'dd MMM yyyy, hh:mm a');
}

export function formatTimeAgo(date: string | Date | null | undefined): string {
  if (!date) return '—';
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(d)) return '—';
  return formatDistanceToNow(d, { addSuffix: true });
}

export function formatStructureType(type: string): string {
  const map: Record<string, string> = {
    DAM: 'Dam',
    CANAL: 'Canal',
    BANDHARA: 'Bandhara',
    CHECK_DAM: 'Check Dam',
    CAUSEWAY: 'Causeway',
    TIDAL_REGULATOR: 'Tidal Regulator',
    CANAL_CROSS_DRAINAGE: 'Canal Cross Drainage',
    SALINITY_CONTROL: 'Salinity Control',
    OTHER: 'Other',
  };
  return map[type] || type;
}

export function formatSiteStatus(status: string): string {
  const map: Record<string, string> = {
    ACTIVE: 'Active',
    INACTIVE: 'Inactive',
    COMPLETED: 'Completed',
    UNDER_OBSERVATION: 'Under Observation',
  };
  return map[status] || status;
}

export interface SiteLocationFields {
  village?: string | null;
  taluka?: string | null;
  district?: string | null;
  state?: string | null;
  pincode?: string | null;
  address?: string | null;
}

export function formatSiteLocation(site: SiteLocationFields, fallback = 'Location not provided'): string {
  const locality = [site.village, site.taluka, site.district, site.state]
    .map((part) => part?.trim())
    .filter(Boolean);
  const withPincode = site.pincode?.trim() ? `${locality.join(', ')} - ${site.pincode.trim()}` : locality.join(', ');
  return withPincode || site.address?.trim() || fallback;
}

export function formatIssueStatus(status: string): string {
  const map: Record<string, string> = {
    OPEN: 'Open',
    RECTIFICATION_REQUIRED: 'Rectification Required',
    REINSPECTION_REQUIRED: 'Re-inspection Required',
    VERIFIED: 'Verified',
    CLOSED: 'Closed',
  };
  return map[status] || status;
}

export function formatIssueSeverity(severity: string): string {
  const map: Record<string, string> = {
    LOW: 'Low',
    MEDIUM: 'Medium',
    HIGH: 'High',
    CRITICAL: 'Critical',
  };
  return map[severity] || severity;
}

export function formatVisitStatus(status: string): string {
  const map: Record<string, string> = {
    DRAFT: 'Draft',
    COMPLETED: 'Completed',
    REQUIRES_REINSPECTION: 'Requires Re-inspection',
  };
  return map[status] || status;
}

export function formatTestResult(result: string): string {
  const map: Record<string, string> = {
    PASS: 'Pass',
    FAIL: 'Fail',
    PENDING: 'Pending',
  };
  return map[result] || result;
}

export function formatChecklistResult(result: string | null): string {
  if (!result) return 'Not Checked';
  const map: Record<string, string> = {
    PASS: 'Pass',
    FAIL: 'Fail',
    NA: 'N/A',
    OBSERVATION: 'Observation',
  };
  return map[result] || result;
}

export function formatPhotoCategory(cat: string): string {
  const map: Record<string, string> = {
    BEFORE_WORK: 'Before Work',
    DURING_WORK: 'During Work',
    COMPLETED_WORK: 'Completed Work',
    QUALITY_ISSUE: 'Quality Issue',
    MEASUREMENT: 'Measurement',
    STRUCTURE: 'Structure',
    OTHER: 'Other',
  };
  return map[cat] || cat;
}

export function formatTestType(type: string): string {
  const map: Record<string, string> = {
    CONCRETE_CUBE: 'Concrete Cube Test',
    CEMENT: 'Cement Test',
    STEEL: 'Steel Test',
    AGGREGATE: 'Aggregate Test',
    SOIL: 'Soil Test',
    COMPACTION: 'Compaction Test',
    BITUMEN: 'Bitumen Test',
    OTHER: 'Other',
  };
  return map[type] || type;
}

export function formatReinspectionResult(result: string | null): string {
  if (!result) return 'Pending';
  const map: Record<string, string> = {
    RESOLVED: 'Resolved',
    NOT_RESOLVED: 'Not Resolved',
    PARTIALLY_RESOLVED: 'Partially Resolved',
  };
  return map[result] || result;
}

export function generateIssueCode(): string {
  const now = new Date();
  const yr = now.getFullYear().toString().slice(-2);
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const rand = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `ISS-${yr}${month}-${rand}`;
}

export function getSeverityColor(severity: string): string {
  const map: Record<string, string> = {
    LOW: 'bg-blue-100 text-blue-800 border-blue-200',
    MEDIUM: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    HIGH: 'bg-orange-100 text-orange-800 border-orange-200',
    CRITICAL: 'bg-red-100 text-red-800 border-red-200',
  };
  return map[severity] || 'bg-gray-100 text-gray-800 border-gray-200';
}

export function getStatusColor(status: string): string {
  const map: Record<string, string> = {
    ACTIVE: 'bg-green-100 text-green-800 border-green-200',
    INACTIVE: 'bg-gray-100 text-gray-800 border-gray-200',
    COMPLETED: 'bg-blue-100 text-blue-800 border-blue-200',
    UNDER_OBSERVATION: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    OPEN: 'bg-red-100 text-red-800 border-red-200',
    RECTIFICATION_REQUIRED: 'bg-orange-100 text-orange-800 border-orange-200',
    REINSPECTION_REQUIRED: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    VERIFIED: 'bg-green-100 text-green-800 border-green-200',
    CLOSED: 'bg-gray-100 text-gray-800 border-gray-200',
    DRAFT: 'bg-gray-100 text-gray-800 border-gray-200',
    REQUIRES_REINSPECTION: 'bg-orange-100 text-orange-800 border-orange-200',
    PASS: 'bg-green-100 text-green-800 border-green-200',
    FAIL: 'bg-red-100 text-red-800 border-red-200',
    PENDING: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    RESOLVED: 'bg-green-100 text-green-800 border-green-200',
    NOT_RESOLVED: 'bg-red-100 text-red-800 border-red-200',
    PARTIALLY_RESOLVED: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  };
  return map[status] || 'bg-gray-100 text-gray-800 border-gray-200';
}
