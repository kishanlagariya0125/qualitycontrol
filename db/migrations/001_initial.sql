-- ============================================================
-- Quality Control Site Inspection & Monitoring System
-- PostgreSQL Database Migration
-- Narmada Water Resources, Water Supply & Kalpsar Department
-- Quality Control Sub-Division, Jamnagar, Gujarat
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE user_role AS ENUM ('ADMIN', 'OFFICER', 'VIEWER');

CREATE TYPE structure_type AS ENUM (
  'DAM', 'CANAL', 'BANDHARA', 'CHECK_DAM', 'CAUSEWAY',
  'TIDAL_REGULATOR', 'CANAL_CROSS_DRAINAGE', 'SALINITY_CONTROL', 'OTHER'
);

CREATE TYPE site_status AS ENUM ('ACTIVE', 'INACTIVE', 'COMPLETED', 'UNDER_OBSERVATION');

CREATE TYPE visit_status AS ENUM ('DRAFT', 'COMPLETED', 'REQUIRES_REINSPECTION');

CREATE TYPE checklist_result AS ENUM ('PASS', 'FAIL', 'NA', 'OBSERVATION');

CREATE TYPE photo_category AS ENUM (
  'BEFORE_WORK', 'DURING_WORK', 'COMPLETED_WORK',
  'QUALITY_ISSUE', 'MEASUREMENT', 'STRUCTURE', 'OTHER'
);

CREATE TYPE test_type AS ENUM (
  'CONCRETE_CUBE', 'CEMENT', 'STEEL', 'AGGREGATE',
  'SOIL', 'COMPACTION', 'BITUMEN', 'OTHER'
);

CREATE TYPE test_result AS ENUM ('PASS', 'FAIL', 'PENDING');

CREATE TYPE issue_severity AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

CREATE TYPE issue_status AS ENUM (
  'OPEN', 'RECTIFICATION_REQUIRED', 'REINSPECTION_REQUIRED', 'VERIFIED', 'CLOSED'
);

CREATE TYPE reinspection_result AS ENUM ('RESOLVED', 'NOT_RESOLVED', 'PARTIALLY_RESOLVED');

CREATE TYPE notification_type AS ENUM (
  'VISIT_UPCOMING', 'REINSPECTION_DUE', 'ISSUE_OPEN',
  'TEST_FAILED', 'REPORT_PENDING', 'INSPECTION_SCHEDULED'
);

-- ============================================================
-- TABLES
-- ============================================================

-- Users
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  google_subject VARCHAR(255),
  full_name VARCHAR(255) NOT NULL,
  role user_role NOT NULL DEFAULT 'OFFICER',
  designation VARCHAR(255),
  phone VARCHAR(20),
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_users_google_subject ON users(google_subject) WHERE google_subject IS NOT NULL;

CREATE TABLE password_reset_otps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  otp_hash VARCHAR(64) NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_password_reset_otps_user_created ON password_reset_otps(user_id, created_at DESC);

-- Sites (PERMANENT RECORD)
CREATE TABLE sites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  site_code VARCHAR(50) UNIQUE NOT NULL,
  site_name VARCHAR(500) NOT NULL,
  structure_type structure_type NOT NULL,
  description TEXT,
  village VARCHAR(255),
  taluka VARCHAR(255),
  district VARCHAR(255) DEFAULT 'Jamnagar',
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  address TEXT,
  status site_status NOT NULL DEFAULT 'ACTIVE',
  first_inspection_date DATE,
  last_inspection_date DATE,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Site Visits
CREATE TABLE site_visits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  visit_number INTEGER NOT NULL,
  visit_date DATE NOT NULL,
  visit_time TIME,
  officer_id UUID REFERENCES users(id),
  purpose TEXT,
  work_stage VARCHAR(255),
  general_observation TEXT,
  quality_observation TEXT,
  recommendations TEXT,
  next_inspection_date DATE,
  status visit_status NOT NULL DEFAULT 'DRAFT',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(site_id, visit_number)
);

-- Checklist Templates (Admin-managed, per structure type)
CREATE TABLE checklist_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  structure_type structure_type NOT NULL,
  item_name VARCHAR(500) NOT NULL,
  item_description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Inspection Checklist (per visit, filled from template)
CREATE TABLE inspection_checklists (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  visit_id UUID NOT NULL REFERENCES site_visits(id) ON DELETE CASCADE,
  site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  template_item_id UUID REFERENCES checklist_templates(id),
  item_name VARCHAR(500) NOT NULL,
  result checklist_result,
  remarks TEXT,
  photo_url VARCHAR(1000),
  reference_value VARCHAR(255),
  observed_value VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Inspection Observations
CREATE TABLE inspection_observations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  visit_id UUID NOT NULL REFERENCES site_visits(id) ON DELETE CASCADE,
  site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  observation_type VARCHAR(100) NOT NULL DEFAULT 'GENERAL',
  observation TEXT NOT NULL,
  location_or_chainage VARCHAR(255),
  severity issue_severity,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Site Photos
CREATE TABLE site_photos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  visit_id UUID REFERENCES site_visits(id) ON DELETE SET NULL,
  file_url VARCHAR(1000) NOT NULL,
  file_name VARCHAR(500),
  category photo_category NOT NULL DEFAULT 'OTHER',
  description TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  captured_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Measurements
CREATE TABLE measurements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  visit_id UUID REFERENCES site_visits(id) ON DELETE SET NULL,
  parameter VARCHAR(255) NOT NULL,
  location_or_chainage VARCHAR(255),
  reference_value DECIMAL(12, 4),
  observed_value DECIMAL(12, 4),
  unit VARCHAR(50) NOT NULL,
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Quality Tests
CREATE TABLE quality_tests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  visit_id UUID REFERENCES site_visits(id) ON DELETE SET NULL,
  sample_id VARCHAR(100),
  material VARCHAR(255) NOT NULL,
  test_type test_type NOT NULL DEFAULT 'OTHER',
  sample_date DATE,
  test_date DATE,
  reference_value VARCHAR(255),
  actual_result VARCHAR(255),
  unit VARCHAR(50),
  result test_result NOT NULL DEFAULT 'PENDING',
  laboratory VARCHAR(255),
  remarks TEXT,
  report_file_url VARCHAR(1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Issues / Defects
CREATE TABLE issues (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  issue_code VARCHAR(50) UNIQUE NOT NULL,
  site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  visit_id UUID REFERENCES site_visits(id) ON DELETE SET NULL,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  category VARCHAR(255),
  severity issue_severity NOT NULL DEFAULT 'MEDIUM',
  location_or_chainage VARCHAR(255),
  reported_date DATE NOT NULL DEFAULT CURRENT_DATE,
  recommended_action TEXT,
  target_date DATE,
  status issue_status NOT NULL DEFAULT 'OPEN',
  resolution_notes TEXT,
  resolved_date DATE,
  reported_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Issue Updates (History Timeline)
CREATE TABLE issue_updates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  issue_id UUID NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  update_type VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  old_status issue_status,
  new_status issue_status,
  updated_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Re-inspections
CREATE TABLE reinspections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  issue_id UUID NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  scheduled_date DATE NOT NULL,
  completed_date DATE,
  officer_id UUID REFERENCES users(id),
  observation TEXT,
  result reinspection_result,
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Reports
CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  visit_id UUID REFERENCES site_visits(id) ON DELETE SET NULL,
  report_type VARCHAR(100) NOT NULL DEFAULT 'INSPECTION',
  title VARCHAR(500) NOT NULL,
  description TEXT,
  file_url VARCHAR(1000),
  generated_by UUID REFERENCES users(id),
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Documents
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  visit_id UUID REFERENCES site_visits(id) ON DELETE SET NULL,
  doc_type VARCHAR(100) NOT NULL DEFAULT 'OTHER',
  title VARCHAR(500) NOT NULL,
  description TEXT,
  file_url VARCHAR(1000) NOT NULL,
  file_name VARCHAR(500),
  file_size INTEGER,
  uploaded_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Notifications
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title VARCHAR(500) NOT NULL,
  message TEXT,
  link VARCHAR(500),
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_sites_structure_type ON sites(structure_type);
CREATE INDEX idx_sites_status ON sites(status);
CREATE INDEX idx_sites_district ON sites(district);
CREATE INDEX idx_sites_taluka ON sites(taluka);
CREATE INDEX idx_sites_created_at ON sites(created_at);
CREATE INDEX idx_sites_site_code ON sites(site_code);

CREATE INDEX idx_visits_site_id ON site_visits(site_id);
CREATE INDEX idx_visits_visit_date ON site_visits(visit_date);
CREATE INDEX idx_visits_officer_id ON site_visits(officer_id);
CREATE INDEX idx_visits_status ON site_visits(status);

CREATE INDEX idx_checklist_templates_type ON checklist_templates(structure_type);
CREATE INDEX idx_inspection_checklists_visit ON inspection_checklists(visit_id);
CREATE INDEX idx_inspection_checklists_site ON inspection_checklists(site_id);

CREATE INDEX idx_observations_visit ON inspection_observations(visit_id);
CREATE INDEX idx_observations_site ON inspection_observations(site_id);

CREATE INDEX idx_photos_site ON site_photos(site_id);
CREATE INDEX idx_photos_visit ON site_photos(visit_id);
CREATE INDEX idx_photos_category ON site_photos(category);

CREATE INDEX idx_measurements_site ON measurements(site_id);
CREATE INDEX idx_measurements_visit ON measurements(visit_id);

CREATE INDEX idx_tests_site ON quality_tests(site_id);
CREATE INDEX idx_tests_visit ON quality_tests(visit_id);
CREATE INDEX idx_tests_result ON quality_tests(result);

CREATE INDEX idx_issues_site ON issues(site_id);
CREATE INDEX idx_issues_visit ON issues(visit_id);
CREATE INDEX idx_issues_status ON issues(status);
CREATE INDEX idx_issues_severity ON issues(severity);
CREATE INDEX idx_issues_created_at ON issues(created_at);

CREATE INDEX idx_issue_updates_issue ON issue_updates(issue_id);
CREATE INDEX idx_reinspections_issue ON reinspections(issue_id);
CREATE INDEX idx_reinspections_site ON reinspections(site_id);

CREATE INDEX idx_reports_site ON reports(site_id);
CREATE INDEX idx_documents_site ON documents(site_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = false;

-- ============================================================
-- TRIGGERS: auto-update updated_at
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_sites_updated_at BEFORE UPDATE ON sites FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_visits_updated_at BEFORE UPDATE ON site_visits FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_checklists_updated_at BEFORE UPDATE ON inspection_checklists FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_observations_updated_at BEFORE UPDATE ON inspection_observations FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_measurements_updated_at BEFORE UPDATE ON measurements FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_tests_updated_at BEFORE UPDATE ON quality_tests FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_issues_updated_at BEFORE UPDATE ON issues FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_reinspections_updated_at BEFORE UPDATE ON reinspections FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_checklist_templates_updated_at BEFORE UPDATE ON checklist_templates FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- TRIGGERS: keep visit/issue child records attached to the same site
-- ============================================================

CREATE OR REPLACE FUNCTION enforce_site_relationship()
RETURNS TRIGGER AS $$
DECLARE
  expected_site_id UUID;
BEGIN
  IF TG_TABLE_NAME = 'reinspections' THEN
    SELECT site_id INTO expected_site_id FROM issues WHERE id = NEW.issue_id;
  ELSIF NEW.visit_id IS NOT NULL THEN
    SELECT site_id INTO expected_site_id FROM site_visits WHERE id = NEW.visit_id;
  ELSE
    RETURN NEW;
  END IF;

  IF expected_site_id IS NULL OR expected_site_id <> NEW.site_id THEN
    RAISE EXCEPTION 'site relationship mismatch for %', TG_TABLE_NAME
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_checklists_site_relationship
  BEFORE INSERT OR UPDATE OF site_id, visit_id ON inspection_checklists
  FOR EACH ROW EXECUTE FUNCTION enforce_site_relationship();
CREATE TRIGGER trg_observations_site_relationship
  BEFORE INSERT OR UPDATE OF site_id, visit_id ON inspection_observations
  FOR EACH ROW EXECUTE FUNCTION enforce_site_relationship();
CREATE TRIGGER trg_photos_site_relationship
  BEFORE INSERT OR UPDATE OF site_id, visit_id ON site_photos
  FOR EACH ROW EXECUTE FUNCTION enforce_site_relationship();
CREATE TRIGGER trg_measurements_site_relationship
  BEFORE INSERT OR UPDATE OF site_id, visit_id ON measurements
  FOR EACH ROW EXECUTE FUNCTION enforce_site_relationship();
CREATE TRIGGER trg_tests_site_relationship
  BEFORE INSERT OR UPDATE OF site_id, visit_id ON quality_tests
  FOR EACH ROW EXECUTE FUNCTION enforce_site_relationship();
CREATE TRIGGER trg_issues_site_relationship
  BEFORE INSERT OR UPDATE OF site_id, visit_id ON issues
  FOR EACH ROW EXECUTE FUNCTION enforce_site_relationship();
CREATE TRIGGER trg_reinspections_site_relationship
  BEFORE INSERT OR UPDATE OF site_id, issue_id ON reinspections
  FOR EACH ROW EXECUTE FUNCTION enforce_site_relationship();
CREATE TRIGGER trg_reports_site_relationship
  BEFORE INSERT OR UPDATE OF site_id, visit_id ON reports
  FOR EACH ROW EXECUTE FUNCTION enforce_site_relationship();
CREATE TRIGGER trg_documents_site_relationship
  BEFORE INSERT OR UPDATE OF site_id, visit_id ON documents
  FOR EACH ROW EXECUTE FUNCTION enforce_site_relationship();
