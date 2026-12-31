'use server';

import { redirect } from 'next/navigation';
import { requireAuth } from '@/lib/auth';
import { query } from '@/lib/db';

export async function saveOfficerProfileAction(formData: FormData): Promise<void> {
  const user = await requireAuth();
  const firstName = String(formData.get('firstName') || '').trim();
  const middleName = String(formData.get('middleName') || '').trim();
  const lastName = String(formData.get('lastName') || '').trim();
  const hrpnNumber = String(formData.get('hrpnNumber') || '').trim();
  const phone = String(formData.get('phone') || '').trim();
  const officeName = String(formData.get('officeName') || '').trim();

  if (!firstName || !lastName || !officeName || !/^\d{8}$/.test(hrpnNumber) || !/^\d{10}$/.test(phone)) {
    redirect('/complete-profile?error=Enter valid required details. HRPN must be 8 digits and mobile must be 10 digits.');
  }

  const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ');
  try {
    await query(`
      UPDATE users SET first_name = $1, middle_name = $2, last_name = $3,
        full_name = $4, hrpn_number = $5, phone = $6, office_name = $7,
        profile_completed_at = NOW(), updated_at = NOW()
      WHERE id = $8
    `, [firstName, middleName || null, lastName, fullName, hrpnNumber, phone, officeName, user.id]);
  } catch (error: unknown) {
    if ((error as { code?: string }).code === '23505') {
      redirect('/complete-profile?error=This HRPN number is already registered.');
    }
    throw error;
  }
  redirect('/dashboard');
}
