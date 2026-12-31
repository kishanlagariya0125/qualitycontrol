import { z } from 'zod';

// ============================================================
// Auth
// ============================================================
export const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'New password must contain at least one letter')
      .regex(/[0-9]/, 'New password must contain at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New password and confirmation do not match',
    path: ['confirmPassword'],
  });

export const passwordResetRequestSchema = z.object({
  email: z.string().email('Valid email is required'),
});

export const passwordResetSchema = z
  .object({
    email: z.string().email('Valid email is required'),
    otp: z.string().regex(/^\d{6}$/, 'Enter the 6-digit OTP'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'New password must contain at least one letter')
      .regex(/[0-9]/, 'New password must contain at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New password and confirmation do not match',
    path: ['confirmPassword'],
  });

// ============================================================
// Site
// ============================================================
export const structureTypes = [
  'DAM', 'CANAL', 'BANDHARA', 'CHECK_DAM', 'CAUSEWAY',
  'TIDAL_REGULATOR', 'CANAL_CROSS_DRAINAGE', 'SALINITY_CONTROL', 'OTHER',
] as const;

export const siteStatuses = ['ACTIVE', 'INACTIVE', 'COMPLETED', 'UNDER_OBSERVATION'] as const;
export const locationSources = ['MANUAL', 'SEARCH', 'CURRENT_LOCATION'] as const;

const optionalPincode = z
  .string()
  .regex(/^\d{6}$/, 'Pincode must be a valid 6-digit Indian pincode')
  .optional();

const siteLocationFields = {
  village: z.string().max(200).optional(),
  taluka: z.string().max(200).optional(),
  district: z.string().max(200).optional(),
  state: z.string().max(100).optional(),
  pincode: optionalPincode,
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  address: z.string().max(1000).optional(),
  locationSource: z.enum(locationSources).default('MANUAL'),
  gpsAccuracyM: z.number().finite().nonnegative().max(100000).optional().nullable(),
  locationConfirmed: z.boolean().default(false),
};

const validateCoordinatePair = <T extends { latitude?: number | null; longitude?: number | null; locationConfirmed?: boolean }>(schema: z.ZodType<T>) =>
  schema.superRefine((value, ctx) => {
    if ((value.latitude == null) !== (value.longitude == null)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Latitude and longitude must be provided together',
        path: value.latitude == null ? ['latitude'] : ['longitude'],
      });
    }
    if (value.latitude != null && value.longitude != null && value.locationConfirmed !== true) {
      ctx.addIssue({ code: 'custom', message: 'Please review and confirm the selected location before saving', path: ['locationConfirmed'] });
    }
  });

export const createSiteSchema = validateCoordinatePair(z.object({
  subdivisionId: z.string().uuid('Sub-division is required'),
  siteCode: z.string().min(1, 'Site code is required').max(50),
  siteName: z.string().min(1, 'Site name is required').max(500),
  structureType: z.enum(structureTypes),
  description: z.string().optional(),
  ...siteLocationFields,
  status: z.enum(siteStatuses).default('ACTIVE'),
  soName: z.string().min(1, 'SO name is required').max(255),
  soMobile: z.string().regex(/^\d{10}$/, 'SO mobile number must be 10 digits'),
}));

export const updateSiteSchema = validateCoordinatePair(z.object({
  siteName: z.string().min(1, 'Site name is required').max(500).optional(),
  structureType: z.enum(structureTypes).optional(),
  description: z.string().optional(),
  village: z.string().max(200).optional(),
  taluka: z.string().max(200).optional(),
  district: z.string().max(200).optional(),
  state: z.string().max(100).optional(),
  pincode: optionalPincode,
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  address: z.string().max(1000).optional(),
  locationSource: z.enum(locationSources).optional(),
  gpsAccuracyM: z.number().finite().nonnegative().max(100000).optional().nullable(),
  locationConfirmed: z.boolean().optional(),
  status: z.enum(siteStatuses).optional(),
}));

// ============================================================
// Visit
// ============================================================
export const visitStatuses = ['DRAFT', 'COMPLETED', 'REQUIRES_REINSPECTION'] as const;

export const createVisitSchema = z.object({
  visitDate: z.string().min(1, 'Visit date is required'),
  visitTime: z.string().optional(),
  purpose: z.string().optional(),
  workStage: z.string().optional(),
  generalObservation: z.string().optional(),
  qualityObservation: z.string().optional(),
  recommendations: z.string().optional(),
  nextInspectionDate: z.string().optional(),
  status: z.enum(visitStatuses).default('DRAFT'),
});

// ============================================================
// Observation
// ============================================================
export const createObservationSchema = z.object({
  visitId: z.string().uuid(),
  observationType: z.string().default('GENERAL'),
  observation: z.string().min(1, 'Observation is required'),
  locationOrChainage: z.string().optional(),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
});

// ============================================================
// Measurement
// ============================================================
export const createMeasurementSchema = z.object({
  visitId: z.string().uuid().optional(),
  parameter: z.string().min(1, 'Parameter name is required'),
  locationOrChainage: z.string().optional(),
  referenceValue: z.number().optional().nullable(),
  observedValue: z.number().optional().nullable(),
  unit: z.string().min(1, 'Unit is required'),
  remarks: z.string().optional(),
});

// ============================================================
// Quality Test
// ============================================================
export const testTypes = [
  'CONCRETE_CUBE', 'CEMENT', 'STEEL', 'AGGREGATE',
  'SOIL', 'COMPACTION', 'BITUMEN', 'OTHER',
] as const;

export const testResults = ['PASS', 'FAIL', 'PENDING'] as const;

export const createTestSchema = z.object({
  visitId: z.string().uuid().optional(),
  sampleId: z.string().optional(),
  material: z.string().min(1, 'Material is required'),
  testType: z.enum(testTypes),
  sampleDate: z.string().optional(),
  testDate: z.string().optional(),
  referenceValue: z.string().optional(),
  actualResult: z.string().optional(),
  unit: z.string().optional(),
  result: z.enum(testResults).default('PENDING'),
  laboratory: z.string().optional(),
  remarks: z.string().optional(),
});

// ============================================================
// Issue
// ============================================================
export const issueSeverities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export const issueStatuses = ['OPEN', 'RECTIFICATION_REQUIRED', 'REINSPECTION_REQUIRED', 'VERIFIED', 'CLOSED'] as const;

export const createIssueSchema = z.object({
  visitId: z.string().uuid().optional(),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  category: z.string().optional(),
  severity: z.enum(issueSeverities).default('MEDIUM'),
  locationOrChainage: z.string().optional(),
  recommendedAction: z.string().optional(),
  targetDate: z.string().optional(),
});

export const updateIssueStatusSchema = z.object({
  status: z.enum(issueStatuses),
  description: z.string().min(1, 'Update description is required'),
  resolutionNotes: z.string().optional(),
});

// ============================================================
// Reinspection
// ============================================================
export const reinspectionResults = ['RESOLVED', 'NOT_RESOLVED', 'PARTIALLY_RESOLVED'] as const;

export const createReinspectionSchema = z.object({
  issueId: z.string().uuid(),
  scheduledDate: z.string().min(1, 'Scheduled date is required'),
  completedDate: z.string().optional(),
  observation: z.string().optional(),
  result: z.enum(reinspectionResults).optional(),
  remarks: z.string().optional(),
});

// ============================================================
// Photo
// ============================================================
export const photoCategories = [
  'BEFORE_WORK', 'DURING_WORK', 'COMPLETED_WORK',
  'QUALITY_ISSUE', 'MEASUREMENT', 'STRUCTURE', 'OTHER',
] as const;

export const uploadPhotoSchema = z.object({
  visitId: z.string().uuid().optional(),
  category: z.enum(photoCategories).default('OTHER'),
  description: z.string().optional(),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
});

// ============================================================
// Checklist
// ============================================================
export const checklistResults = ['PASS', 'FAIL', 'NA', 'OBSERVATION'] as const;

export const updateChecklistItemSchema = z.object({
  result: z.enum(checklistResults),
  remarks: z.string().optional(),
  referenceValue: z.string().optional(),
  observedValue: z.string().optional(),
});

// ============================================================
// Document
// ============================================================
export const createDocumentSchema = z.object({
  visitId: z.string().uuid().optional(),
  docType: z.string().default('OTHER'),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
});
