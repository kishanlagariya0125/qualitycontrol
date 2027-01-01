// Type definitions for the QC Inspection System

export interface User {
  id: string;
  email: string;
  password_hash: string;
  google_subject?: string | null;
  full_name: string;
  role: 'ADMIN' | 'OFFICER' | 'VIEWER';
  first_name?: string | null;
  middle_name?: string | null;
  last_name?: string | null;
  hrpn_number?: string | null;
  office_name?: string | null;
  profile_completed_at?: string | null;
  subdivision_id?: string | null;
  so_name?: string | null;
  so_mobile?: string | null;
  designation: string | null;
  phone: string | null;
  is_active: boolean;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export type StructureType =
  | 'DAM' | 'CANAL' | 'BANDHARA' | 'CHECK_DAM' | 'CAUSEWAY'
  | 'TIDAL_REGULATOR' | 'CANAL_CROSS_DRAINAGE' | 'SALINITY_CONTROL' | 'OTHER';

export type SiteStatus = 'ACTIVE' | 'INACTIVE' | 'COMPLETED' | 'UNDER_OBSERVATION';
export type LocationSource = 'MANUAL' | 'SEARCH' | 'CURRENT_LOCATION';

export interface Site {
  id: string;
  site_code: string;
  site_name: string;
  structure_type: StructureType;
  description: string | null;
  village: string | null;
  taluka: string | null;
  district: string | null;
  state: string | null;
  pincode: string | null;
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  location_source: LocationSource | null;
  gps_accuracy_m: number | null;
  status: SiteStatus;
  first_inspection_date: string | null;
  last_inspection_date: string | null;
  created_by: string | null;
  host_id: string | null;
  created_at: string;
  updated_at: string;
}

export type VisitStatus = 'DRAFT' | 'COMPLETED' | 'REQUIRES_REINSPECTION';

export interface SiteVisit {
  id: string;
  site_id: string;
  visit_number: number;
  visit_date: string;
  visit_time: string | null;
  officer_id: string | null;
  purpose: string | null;
  work_stage: string | null;
  general_observation: string | null;
  quality_observation: string | null;
  recommendations: string | null;
  next_inspection_date: string | null;
  status: VisitStatus;
  created_at: string;
  updated_at: string;
  // joined fields
  officer_name?: string;
  site_name?: string;
  site_code?: string;
  structure_type?: StructureType;
}

export type ChecklistResult = 'PASS' | 'FAIL' | 'NA' | 'OBSERVATION';

export interface ChecklistTemplate {
  id: string;
  structure_type: StructureType;
  item_name: string;
  item_description: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface InspectionChecklist {
  id: string;
  visit_id: string;
  site_id: string;
  template_item_id: string | null;
  item_name: string;
  result: ChecklistResult | null;
  remarks: string | null;
  method_code?: string | null;
  photo_url: string | null;
  reference_value: string | null;
  observed_value: string | null;
  created_at: string;
  updated_at: string;
}

export interface InspectionObservation {
  id: string;
  visit_id: string;
  site_id: string;
  observation_type: string;
  observation: string;
  location_or_chainage: string | null;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | null;
  created_at: string;
  updated_at: string;
}

export type PhotoCategory =
  | 'BEFORE_WORK' | 'DURING_WORK' | 'COMPLETED_WORK'
  | 'QUALITY_ISSUE' | 'MEASUREMENT' | 'STRUCTURE' | 'OTHER';

export type PhotoLocationSource = 'CURRENT_LOCATION' | 'SEARCH' | 'MAP_ADJUSTED' | 'UNAVAILABLE' | 'LEGACY';

export interface SitePhoto {
  id: string;
  site_id: string;
  visit_id: string | null;
  file_url: string;
  file_name: string | null;
  category: PhotoCategory;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  captured_at: string | null;
  created_at: string;
  accuracy_meters: number | null;
  location_source: PhotoLocationSource;
  captured_address: string | null;
  original_object_key: string | null;
  stamped_object_key: string | null;
  original_url?: string | null;
}

export interface Measurement {
  id: string;
  site_id: string;
  visit_id: string | null;
  parameter: string;
  location_or_chainage: string | null;
  reference_value: number | null;
  observed_value: number | null;
  unit: string;
  remarks: string | null;
  created_at: string;
  updated_at: string;
  // joined
  visit_number?: number;
  visit_date?: string;
}

export type TestType =
  | 'CONCRETE_CUBE' | 'CEMENT' | 'STEEL' | 'AGGREGATE'
  | 'SOIL' | 'COMPACTION' | 'BITUMEN' | 'OTHER';

export type TestResult = 'PASS' | 'FAIL' | 'PENDING';

export interface QualityTest {
  id: string;
  site_id: string;
  visit_id: string | null;
  sample_id: string | null;
  material: string;
  test_type: TestType;
  sample_date: string | null;
  test_date: string | null;
  reference_value: string | null;
  actual_result: string | null;
  unit: string | null;
  result: TestResult;
  laboratory: string | null;
  remarks: string | null;
  report_file_url: string | null;
  created_at: string;
  updated_at: string;
  // joined
  visit_number?: number;
  visit_date?: string;
}

export type LabVerificationStatus = 'DRAFT' | 'NEEDS_VERIFICATION' | 'VERIFIED' | 'APPROVED' | 'RETIRED';
export type LabRequestStatus = 'DRAFT' | 'PENDING_TEST' | 'PENDING_EVALUATION' | 'PASS' | 'FAIL' | 'REVIEW_REQUIRED' | 'NOT_EVALUATED' | 'RETEST_REQUIRED' | 'APPROVED' | 'SUPERSEDED';

export interface MaterialCategory {
  id: string;
  code: string;
  name: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface MaterialType {
  id: string;
  category_id: string;
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
  category_name?: string;
}

export interface TestDefinition {
  id: string;
  code: string;
  name: string;
  description: string | null;
  material_family: string | null;
  verification_status: LabVerificationStatus;
  standard_org: string | null;
  standard_number: string | null;
  standard_part: string | null;
  edition_year: number | null;
  clause: string | null;
  method_reference: string | null;
  purpose: string | null;
  formula_key: string | null;
  formula_version: string | null;
  source_notes: string | null;
  definition_kind?: 'PREDEFINED' | 'CUSTOM';
  test_scope?: 'LABORATORY' | 'FIELD' | 'INSPECTION';
  source_url?: string | null;
  last_verified_at?: string | null;
  catalogue_id?: string | null;
  evidence_status?: LabEvidenceStatus | null;
  catalogue_input_spec?: string | null;
  catalogue_criterion_text?: string | null;
  catalogue_rule_type?: string | null;
  catalogue_parameter_count?: number | null;
  catalogue_original_status?: string | null;
  book_group_name?: string | null;
  book_methods?: Array<{ code: string; name: string; source?: string }> | null;
  book_parameters?: Array<{ code: string; name: string; inputType: string; referenceUnit?: string | null; required?: boolean; description?: string; options?: string[] }> | null;
  book_report_template?: Record<string, unknown> | null;
  version_id?: string;
  version_no?: number;
}

export interface LabParameter {
  id: string;
  definition_version_id: string;
  code: string;
  name: string;
  description: string | null;
  help_text: string | null;
  input_type: 'NUMBER' | 'TEXT' | 'DATE' | 'BOOLEAN' | 'SELECT';
  dimension: string | null;
  reference_unit: string | null;
  accepted_units: string[];
  precision_digits: number | null;
  minimum_value: number | null;
  maximum_value: number | null;
  is_required: boolean;
  formula_key: string | null;
  formula_version: string | null;
  report_visible: boolean;
  sort_order: number;
  parameter_role?: 'INPUT' | 'CALCULATED' | 'CATALOGUE_INPUT';
}

export type LabEvidenceStatus = 'VSR' | 'VPR' | 'NV' | 'NV-C' | 'TG';

export interface LabCriterion {
  id?: string;
  parameterCode: string;
  name: string;
  unit?: string | null;
  operator?: string | null;
  minimum?: number | null;
  maximum?: number | null;
  expectedText?: string | null;
  verified: boolean;
  sourceReference?: string | null;
  sourceType?: 'STANDARD' | 'PROJECT_SPECIFICATION' | 'CUSTOM' | 'OFFICIAL_DEFAULT' | null;
  evidenceStatus?: LabEvidenceStatus | null;
  ruleType?: string | null;
  criterionVersion?: number | null;
  criterionText?: string | null;
  originalCriterion?: string | null;
  status?: string;
}

export interface LabSample {
  id: string;
  sample_code: string;
  site_id: string;
  visit_id: string | null;
  category_id: string | null;
  material_type_id: string | null;
  material_description: string;
  grade_or_class: string | null;
  source_or_manufacturer: string | null;
  batch_lot_heat: string | null;
  sampling_location: string | null;
  laboratory: string | null;
  status: string;
  created_at: string;
  site_name?: string;
  site_code?: string;
  visit_number?: number;
  material_type_name?: string;
}

export interface LabTestRequest {
  id: string;
  request_code: string;
  site_id: string;
  visit_id: string | null;
  sample_id: string;
  definition_version_id: string;
  status: LabRequestStatus;
  laboratory: string | null;
  test_date: string | null;
  remarks: string | null;
  method_code?: string | null;
  created_at: string;
  sample_code?: string;
  material_description?: string;
  test_name?: string;
  test_code?: string;
  verification_status?: LabVerificationStatus;
  evidence_status?: LabEvidenceStatus | null;
  formula_key?: string | null;
  formula_version?: string | null;
  site_name?: string;
  site_code?: string;
  visit_number?: number;
}

export interface LabReportReading {
  parameter_code: string;
  raw_value: string | null;
  raw_unit: string | null;
  normalized_value: number | null;
  normalized_unit: string | null;
  value_text: string | null;
  value_boolean: boolean | null;
  revision_no: number;
  created_at: string;
}

export interface LabReportCalculation {
  formulaKey: string;
  formulaVersion: string;
  inputs: Record<string, unknown>;
  outputs: Record<string, unknown>;
  breakdown: string | null;
}

export interface LabReportEvaluation {
  status: string;
  results: Array<Record<string, unknown>>;
  remarks: string | null;
  evaluatedAt: string;
  confidenceLevel?: string;
  confidenceReason?: string | null;
  correctionReason?: string | null;
}

export interface LabReportRequest extends LabTestRequest {
  readings: LabReportReading[];
  criteria: LabCriterion[];
  calculation: LabReportCalculation | null;
  evaluation: LabReportEvaluation | null;
  book_group_name?: string | null;
  book_methods?: Array<{ code: string; name: string; source?: string }> | null;
  book_report_template?: Record<string, unknown> | null;
}

export type IssueSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type IssueStatus = 'OPEN' | 'RECTIFICATION_REQUIRED' | 'REINSPECTION_REQUIRED' | 'VERIFIED' | 'CLOSED';

export interface Issue {
  id: string;
  issue_code: string;
  site_id: string;
  visit_id: string | null;
  title: string;
  description: string | null;
  category: string | null;
  severity: IssueSeverity;
  location_or_chainage: string | null;
  reported_date: string;
  recommended_action: string | null;
  target_date: string | null;
  status: IssueStatus;
  resolution_notes: string | null;
  resolved_date: string | null;
  reported_by: string | null;
  created_at: string;
  updated_at: string;
  // joined
  reporter_name?: string;
  site_name?: string;
}

export interface IssueUpdate {
  id: string;
  issue_id: string;
  update_type: string;
  description: string;
  old_status: IssueStatus | null;
  new_status: IssueStatus | null;
  updated_by: string | null;
  created_at: string;
  // joined
  updater_name?: string;
}

export type ReinspectionResult = 'RESOLVED' | 'NOT_RESOLVED' | 'PARTIALLY_RESOLVED';

export interface Reinspection {
  id: string;
  issue_id: string;
  site_id: string;
  scheduled_date: string;
  completed_date: string | null;
  officer_id: string | null;
  observation: string | null;
  result: ReinspectionResult | null;
  remarks: string | null;
  created_at: string;
  updated_at: string;
  // joined
  officer_name?: string;
  issue_title?: string;
}

export interface Report {
  id: string;
  site_id: string;
  visit_id: string | null;
  report_type: string;
  title: string;
  description: string | null;
  file_url: string | null;
  calculation_file_url?: string | null;
  signature_status?: string | null;
  testing_officer_name?: string | null;
  site_verifier_role?: string | null;
  site_verifier_name?: string | null;
  site_verifier_email?: string | null;
  site_engineer_name?: string | null;
  generated_by: string | null;
  generated_at: string;
  created_at: string;
  // joined
  generator_name?: string;
}

export interface Document {
  id: string;
  site_id: string;
  visit_id: string | null;
  doc_type: string;
  title: string;
  description: string | null;
  file_url: string;
  file_name: string | null;
  file_size: number | null;
  uploaded_by: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string | null;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

// Dashboard stats
export interface DashboardStats {
  totalSites: number;
  todaysVisits: number;
  upcomingVisits: number;
  pendingInspections: number;
  openIssues: number;
  reinspectionsDue: number;
  testsConducted: number;
  totalReports: number;
}

// Timeline event
export interface TimelineEvent {
  id: string;
  date: string;
  type: 'visit' | 'issue' | 'reinspection' | 'test' | 'report' | 'observation' | 'created';
  title: string;
  description?: string;
  status?: string;
  link?: string;
}

export type ActionState = {
  error?: string;
  success?: boolean;
  message?: string;
};
