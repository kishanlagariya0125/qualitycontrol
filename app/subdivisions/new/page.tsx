import Link from 'next/link';
import { requireRole } from '@/lib/auth';
import { createSubdivisionAction } from '@/app/actions/subdivisions';

export default async function NewSubdivisionPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireRole(['ADMIN', 'OFFICER']);
  const params = await searchParams;
  return <div className="mx-auto max-w-xl modernize-card p-6 space-y-5">
    <div><Link href="/dashboard" className="text-sm text-[#5D87FF]">← Dashboard</Link><h1 className="mt-2 text-2xl font-extrabold text-[#2A3547]">Create sub-division</h1><p className="text-sm text-[#5A6A85]">This sub-division will be assigned to your account.</p></div>
    <form action={createSubdivisionAction} className="space-y-4">
      {params.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{params.error}</p>}
      <label className="block text-sm font-semibold">Sub-division name<input required name="name" className="mt-1 w-full rounded-lg border p-2" placeholder="e.g. Jamnagar Sub-Division" /></label>
      <label className="block text-sm font-semibold">Deputy name<input required name="deputyName" className="mt-1 w-full rounded-lg border p-2" /></label>
      <label className="block text-sm font-semibold">Deputy mobile number<input required name="deputyMobile" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} minLength={10} className="mt-1 w-full rounded-lg border p-2" /></label>
      <button className="rounded-lg bg-[#5D87FF] px-4 py-2 font-bold text-white">Create sub-division</button>
    </form>
  </div>;
}
