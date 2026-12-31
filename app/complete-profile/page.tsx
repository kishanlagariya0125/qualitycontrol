import { redirect } from 'next/navigation';
import { requireAuth } from '@/lib/auth';
import { OfficerProfileForm } from '@/components/officer-profile-form';

export default async function CompleteProfilePage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await requireAuth();
  const params = await searchParams;
  if (user.role !== 'VIEWER') redirect('/dashboard');
  return <div className="mx-auto max-w-3xl modernize-card p-6 space-y-5">
    <div><p className="text-xs font-bold uppercase tracking-wider text-[#5D87FF]">Registration details</p><h1 className="text-2xl font-extrabold text-[#2A3547]">Complete your officer profile</h1><p className="mt-1 text-sm text-[#5A6A85]">Enter these details before requesting the OFFICER role. HRPN must be your unique 8-digit number.</p></div>
    <OfficerProfileForm error={params.error} />
  </div>;
}
