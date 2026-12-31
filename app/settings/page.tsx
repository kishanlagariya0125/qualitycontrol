import React from 'react';
import { requireAuth } from '@/lib/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { User as UserIcon, Database, CheckSquare, Settings as SettingsIcon } from 'lucide-react';
import { structureTypes } from '@/lib/validations';
import { formatStructureType } from '@/lib/format';
import { ChangePasswordForm } from '@/components/change-password-form';
import { OfficerProfileForm } from '@/components/officer-profile-form';
import { getOne } from '@/lib/db';
import { getUserProfilesForAdmin } from '@/lib/queries/site-access';
import { AdminUserDirectory } from '@/components/admin-user-directory';

export default async function SettingsPage() {
  const user = await requireAuth();
  const profile = await getOne<{ first_name: string | null; middle_name: string | null; last_name: string | null; hrpn_number: string | null; phone: string | null; office_name: string | null }>(
    'SELECT first_name, middle_name, last_name, hrpn_number, phone, office_name FROM users WHERE id = $1', [user.id]
  );
  const allUsers = user.role === 'ADMIN' ? await getUserProfilesForAdmin() : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#EAEFF4] pb-4">
        <div className="text-xs font-bold text-[#5D87FF] uppercase tracking-wider">
          System Administration & Profile
        </div>
        <h1 className="text-2xl font-extrabold text-[#2A3547] flex items-center gap-2 mt-0.5">
          <SettingsIcon className="h-6 w-6 text-[#5D87FF]" /> System Settings
        </h1>
        <p className="text-xs text-[#5A6A85] mt-1 font-medium">
          Quality Control Sub-Division, Jamnagar • Database & User Profile Configuration
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Profile */}
        <Card className="modernize-card">
          <CardHeader className="pb-3 border-b border-[#EAEFF4]">
            <CardTitle className="text-base font-bold text-[#2A3547] flex items-center gap-2">
              <UserIcon className="h-4 w-4 text-[#5D87FF]" /> Current Officer Profile
            </CardTitle>
            <CardDescription className="text-xs text-[#5A6A85]">Active session details & authorization level</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs pt-4">
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 border-b border-[#EAEFF4] py-1.5">
              <span className="text-[#5A6A85]">Full Name:</span>
              <strong className="text-[#2A3547]">{user?.fullName || 'Er. D. M. Solanki'}</strong>
            </div>
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 border-b border-[#EAEFF4] py-1.5">
              <span className="text-[#5A6A85]">Official Email:</span>
              <strong className="text-[#2A3547] font-mono">{user?.email || 'officer.jamnagar@narmada.gujarat.gov.in'}</strong>
            </div>
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 border-b border-[#EAEFF4] py-1.5">
              <span className="text-[#5A6A85]">Role Privilege:</span>
              <span className="bg-[#ECF2FF] text-[#5D87FF] px-2.5 py-0.5 rounded-full text-xs font-bold border border-[#5D87FF]/20">
                {user?.role || 'OFFICER'}
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 py-1.5">
              <span className="text-[#5A6A85]">Designation:</span>
              <strong className="text-[#2A3547]">{user?.designation || 'Deputy Executive Engineer (QC)'}</strong>
            </div>
          </CardContent>
        </Card>

        <ChangePasswordForm />

        {/* Database Architecture */}
        <Card className="modernize-card">
          <CardHeader className="pb-3 border-b border-[#EAEFF4]">
            <CardTitle className="text-base font-bold text-[#2A3547] flex items-center gap-2">
              <Database className="h-4 w-4 text-[#13DEB9]" /> PostgreSQL Database Architecture
            </CardTitle>
            <CardDescription className="text-xs text-[#5A6A85]">Standard pg driver connection without ORM abstraction</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-[#5A6A85] pt-4">
            <div className="p-3.5 bg-[#F8FAFC] rounded-xl border border-[#EAEFF4] space-y-1">
              <strong className="text-[#2A3547] block font-mono">DATABASE_URL String Format:</strong>
              <code className="text-[11px] bg-[#111C2D] text-[#13DEB9] p-2 rounded-lg block font-mono">
                DATABASE_URL=&quot;postgresql://user:password@host/database?sslmode=require&quot;
              </code>
            </div>
            <div className="space-y-1 leading-relaxed">
              <strong className="text-[#2A3547]">Seamless Cloud Neon PostgreSQL Switch:</strong>
              <p className="text-[#5A6A85]">
                To switch between Local PostgreSQL (pgAdmin) and Cloud Neon PostgreSQL, change only the <code className="bg-[#ECF2FF] text-[#5D87FF] px-1.5 py-0.5 rounded font-bold">DATABASE_URL</code> in your <code className="bg-[#ECF2FF] text-[#5D87FF] px-1.5 py-0.5 rounded font-bold">.env</code> file. No code changes required!
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="modernize-card">
        <CardHeader className="pb-3 border-b border-[#EAEFF4]"><CardTitle className="text-base font-bold text-[#2A3547]">Officer registration details</CardTitle><CardDescription className="text-xs text-[#5A6A85]">Update the details used for role approval and officer identification.</CardDescription></CardHeader>
        <CardContent className="pt-4"><OfficerProfileForm values={{ firstName: profile?.first_name, middleName: profile?.middle_name, lastName: profile?.last_name, hrpnNumber: profile?.hrpn_number, phone: profile?.phone, officeName: profile?.office_name }} /></CardContent>
      </Card>
      {user.role === 'ADMIN' && <AdminUserDirectory users={allUsers} />}

      {/* Structure Types & Checklists Managed */}
      <Card className="modernize-card">
        <CardHeader className="pb-3 border-b border-[#EAEFF4]">
          <CardTitle className="text-base font-bold text-[#2A3547] flex items-center gap-2">
            <CheckSquare className="h-4 w-4 text-[#5D87FF]" /> Supported Civil Engineering Structure Types
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 text-xs">
            {structureTypes.map((type) => (
              <div key={type} className="p-3 bg-[#F8FAFC] rounded-xl border border-[#EAEFF4] font-bold text-[#2A3547]">
                {formatStructureType(type)}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
