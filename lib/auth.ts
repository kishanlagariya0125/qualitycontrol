import 'server-only';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getOne, query } from './db';
import { User } from './types';

const configuredSecret = process.env.AUTH_SECRET;
if (
  !configuredSecret ||
  configuredSecret.length < 32 ||
  configuredSecret === 'your_secure_random_jwt_secret_here' ||
  configuredSecret === 'fallback-secret-change-in-production' ||
  configuredSecret === 'replace-me'
) {
  throw new Error('AUTH_SECRET must be configured with at least 32 characters');
}
const secretKey = new TextEncoder().encode(configuredSecret);

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'OFFICER' | 'VIEWER';
  designation?: string;
}

export async function createToken(user: SessionUser): Promise<string> {
  return new SignJWT({ user })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(secretKey);
}

export async function verifyToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey);
    return (payload as { user: SessionUser }).user;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('session')?.value;
  if (!token) return null;
  const session = await verifyToken(token);
  if (!session) return null;

  const user = await getOne<Pick<User, 'id' | 'email' | 'full_name' | 'role' | 'designation' | 'is_active'>>(
    'SELECT id, email, full_name, role, designation, is_active FROM users WHERE id = $1',
    [session.id]
  );
  if (!user || !user.is_active || user.email !== session.email || user.role !== session.role) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    role: user.role,
    designation: user.designation || undefined,
  };
}

export async function setSession(user: SessionUser): Promise<void> {
  const token = await createToken(user);
  const cookieStore = await cookies();
  cookieStore.set('session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24, // 24 hours
    path: '/',
  });
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete('session');
}

export async function requireAuth(): Promise<SessionUser> {
  const user = await getSession();
  if (!user) redirect('/login');
  return user;
}

export async function requireRole(roles: string[]): Promise<SessionUser> {
  const user = await requireAuth();
  if (!roles.includes(user.role)) redirect('/dashboard');
  return user;
}

export async function updateLastLogin(userId: string): Promise<void> {
  await query('UPDATE users SET last_login = NOW() WHERE id = $1', [userId]);
}
