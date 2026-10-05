'use server';

import { redirect } from 'next/navigation';
import bcrypt from 'bcryptjs';
import { getOne } from '@/lib/db';
import { setSession, clearSession, getSession } from '@/lib/auth';
import { loginSchema } from '@/lib/validations';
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
