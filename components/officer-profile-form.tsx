import { saveOfficerProfileAction } from '@/app/actions/profile';

export function OfficerProfileForm({
  values = {},
  error,
}: {
  values?: { firstName?: string | null; middleName?: string | null; lastName?: string | null; hrpnNumber?: string | null; phone?: string | null; officeName?: string | null };
  error?: string;
}) {
  return <form action={saveOfficerProfileAction} className="space-y-4">
    {error && <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</p>}
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <label className="text-sm font-semibold text-[#2A3547]">First name<input required name="firstName" defaultValue={values.firstName || ''} className="mt-1 w-full rounded-lg border p-2" /></label>
      <label className="text-sm font-semibold text-[#2A3547]">Middle name<input name="middleName" defaultValue={values.middleName || ''} className="mt-1 w-full rounded-lg border p-2" /></label>
      <label className="text-sm font-semibold text-[#2A3547]">Last name<input required name="lastName" defaultValue={values.lastName || ''} className="mt-1 w-full rounded-lg border p-2" /></label>
    </div>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <label className="text-sm font-semibold text-[#2A3547]">HRPN number<input required name="hrpnNumber" inputMode="numeric" pattern="[0-9]{8}" maxLength={8} minLength={8} defaultValue={values.hrpnNumber || ''} className="mt-1 w-full rounded-lg border p-2" /></label>
      <label className="text-sm font-semibold text-[#2A3547]">Mobile number<input required name="phone" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} minLength={10} defaultValue={values.phone || ''} className="mt-1 w-full rounded-lg border p-2" /></label>
      <label className="text-sm font-semibold text-[#2A3547]">Office name<input required name="officeName" defaultValue={values.officeName || ''} className="mt-1 w-full rounded-lg border p-2" /></label>
    </div>
    <button type="submit" className="rounded-lg bg-[#5D87FF] px-4 py-2 font-bold text-white">Save profile and continue</button>
  </form>;
}
