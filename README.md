# Quality Control Site Inspection & Monitoring System
**Narmada Water Resources, Water Supply & Kalpsar Department**  
**Quality Control Sub-Division, Jamnagar, Gujarat**

A complete, production-ready Civil Engineering Quality Control Site Inspection & Monitoring System built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, and native **PostgreSQL** managed through **pgAdmin** or **Neon PostgreSQL**.

---

## 🏛️ Core Domain Rule

> **SITE = PERMANENT RECORD**  
> A site is created once (e.g. *XYZ Check Dam*). Every future visit, inspection checklist, photo, measurement, quality test, defect issue, and re-inspection belongs permanently to this site record. Historical information is never deleted or split into new site records.

---

## 🚀 Tech Stack

- **Frontend**: Next.js App Router (TypeScript, React 19, Tailwind CSS v4, Lucide icons, mobile-first touch-friendly forms)
- **Backend Architecture**: Next.js Server Actions & Route Handlers
- **Database**: Native PostgreSQL via `pg` pool driver (No ORM, pure SQL queries)
- **Database Admin**: Works seamlessly with local PostgreSQL + pgAdmin and cloud Neon PostgreSQL
- **PDF Generation**: Government-format inspection report generator using `jspdf` & `jspdf-autotable`
- **Authentication**: JWT HTTP-only session cookies with role-based privileges (`ADMIN`, `OFFICER`, `VIEWER`)

---

## 📁 Key Routes

- `/login` — Officer Login Portal
- `/dashboard` — Division Overview, Active Defects & Inspection Stats (Strictly NO Financial Data!)
- `/sites` — Permanent Infrastructure Sites Directory & Search
- `/sites/new` — Create Permanent Site Record
- `/sites/[id]` — Site Profile Header, Summary Cards & 10 Interactive Tabs (Overview, Visits, Photos, Observations, Measurements, Tests, Issues, Reports, Documents, Timeline)
- `/sites/[id]/edit` — Edit Site Specifications
- `/sites/[id]/visits` — Site Visits History Log
- `/sites/[id]/visits/new` — Record New Visit (Auto-generates Visit #1, Visit #2...)
- `/sites/[id]/visits/[visitId]` — Visit Details, Structure Checklist, Field Measurements, Quality Tests, Photos, Defects, and PDF Report Generation
- `/sites/[id]/issues` — Defect Issues Timeline & Re-inspections
- `/sites/[id]/measurements` — Measurement Logs & Visit-to-Visit Comparison
- `/sites/[id]/tests` — Concrete Cube, Steel, Soil & Material Tests
- `/sites/[id]/photos` — Photo Gallery with Category & Visit Filters
- `/sites/[id]/reports` — Generated PDF Reports List
- `/sites/[id]/documents` — Technical Drawings & Specifications
- `/calendar` — Field Operations Inspection Calendar
- `/map` — Division Georeferenced Site Map View
- `/reports` — Division-Wide Reports Archive
- `/settings` — Profile, System Roles & Database Configuration

---

## 🛠️ Local PostgreSQL & pgAdmin Setup Instructions

### 1. Prerequisites
- Node.js 18+ installed
- PostgreSQL installed and running on `localhost:5432`
- pgAdmin 4 installed

### 2. Local Database Creation in pgAdmin
1. Open **pgAdmin**.
2. Right-click **Databases** → **Create** → **Database...**
3. Database Name: `qc_db`
4. Owner: `denil` (or `postgres`)
5. Password: `system`

### 3. Environment Variable Configuration (`.env`)
Create a `.env` file in the project root:
```env
DATABASE_URL="postgresql://denil:system@localhost:5432/qc_db"
AUTH_SECRET="narmada_qc_jamnagar_secret_jwt_key_2026_gujarat"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
STORAGE_URL="/uploads"
```

*Note: If your local postgres username is `postgres`, set `DATABASE_URL="postgresql://postgres:system@localhost:5432/qc_db"`.*

### 4. Database Migration & Seeding Commands
Run the node migration and seed scripts:
```bash
# Run PostgreSQL schema migration
npm run db:migrate

# Seed 27 sites (Dams, Canals, Check Dams, Bandharas, Causeways, Tidal Regulators), 
# visits (including 14 visits for XYZ Check Dam), checklists, tests, measurements, 
# photos, issues, re-inspections, and reports:
npm run db:seed
```

### 5. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## ☁️ Neon PostgreSQL Setup Instructions

To switch to cloud Neon PostgreSQL:
1. Create a project in [Neon Console](https://neon.tech).
2. Copy your connection string: `postgresql://user:pass@ep-xyz.neon.tech/neondb?sslmode=require`
3. Update `.env`:
   ```env
   DATABASE_URL="postgresql://user:pass@ep-xyz.neon.tech/neondb?sslmode=require"
   ```
4. Run migration & seed:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```

---

## 🔑 Demo Login Credentials

- **Officer (Full Access)**: `officer.jamnagar@narmada.gujarat.gov.in` / Password: `system`
- **Admin**: `admin@narmada.gujarat.gov.in` / Password: `system`
- **Viewer (Read Only)**: `viewer.jamnagar@narmada.gujarat.gov.in` / Password: `system`

---

## 📝 Verification Checklist (Final Test Scenario)

1. Open **XYZ Check Dam** (`/sites/b0000000-0000-0000-0000-000000000011`).
2. Verify **14 Visit History Logs** spanning from January 2026 to September 2026.
3. Inspect **Visit #10** showing 1.8m downstream apron crack defect (`ISS-2608-0011`).
4. Inspect **Visit #12 & #13** showing polymer epoxy pressure injection re-inspection and issue closure.
5. Click **Generate Inspection Report** to download the official PDF report complete with government header, structure checklist, field measurements, cube test results, defect log, and signature block!
