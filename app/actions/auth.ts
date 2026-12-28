'use server';

import { redirect } from 'next/navigation';
import bcrypt from 'bcryptjs';
import { getOne } from '@/lib/db';
import { setSession, clearSession, getSession } from '@/lib/auth';
import { changePasswordSchema, loginSchema } from '@/lib/validations';
import { User } from '@/lib/types';
import { ActionState } from '@/lib/types';
import { updateLastLogin } from '@/lib/auth';

export async function loginAction(_prevState: ActionState | null, formData: FormData): Promise<ActionState | never> {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  const validation = loginSchema.safeParse({ email, password });
  if (!validation.success) {
    return { error: validation.error.issues[0].message };
  }

  try {
    const user = await getOne<User>('SELECT * FROM users WHERE email = $1 AND is_active = true', [email.toLowerCase().trim()]);
    if (!user) {
      return { error: 'Invalid credentials or inactive user account' };
    }

    const passwordValid = await bcrypt.compare(password, user.password_hash);
    if (!passwordValid) {
      return { error: 'Invalid credentials' };
    }

    await setSession({
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
      designation: user.designation || undefined,
    });
    await updateLastLogin(user.id);
  } catch (error: unknown) {
    console.error('Login action error:', error);
    return { error: 'An unexpected error occurred during login. Please try again.' };
  }

  redirect('/dashboard');
}

export async function logoutAction() {
  await clearSession();
  redirect('/login');
}

export async function getCurrentUser() {
  return getSession();
}

export async function changePasswordAction(
  _prevState: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  const user = await getSession();
  if (!user) {
    return { error: 'Your session has expired. Please sign in again.' };
  }

  const validation = changePasswordSchema.safeParse({
    currentPassword: String(formData.get('currentPassword') ?? ''),
    newPassword: String(formData.get('newPassword') ?? ''),
    confirmPassword: String(formData.get('confirmPassword') ?? ''),
  });

  if (!validation.success) {
    return { error: validation.error.issues[0].message };
  }

  try {
    const account = await getOne<{ password_hash: string }>(
      'SELECT password_hash FROM users WHERE id = $1 AND is_active = true',
      [user.id],
    );

    if (!account || !(await bcrypt.compare(validation.data.currentPassword, account.password_hash))) {
      return { error: 'The current password is incorrect.' };
    }

    if (validation.data.currentPassword === validation.data.newPassword) {
      return { error: 'The new password must be different from the current password.' };
    }

    const passwordHash = await bcrypt.hash(validation.data.newPassword, 12);
    const result = await getOne<{ id: string }>(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2 AND is_active = true RETURNING id',
      [passwordHash, user.id],
    );

    if (!result) {
      return { error: 'Password could not be changed. Please try again.' };
    }

    return { success: true };
  } catch (error: unknown) {
    console.error('Change password action error:', error);
    return { error: 'An unexpected error occurred. Please try again.' };
  }
}
