import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getOne, query } from '@/lib/db';
import { setSession, updateLastLogin } from '@/lib/auth';
import crypto from 'node:crypto';

interface GoogleUserInfo {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
}

function loginError(request: Request, message: string) {
  const url = new URL('/login', request.url);
  url.searchParams.set('error', message);
  return NextResponse.redirect(url);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const googleError = url.searchParams.get('error');
  const cookieStore = await cookies();
  const savedState = cookieStore.get('google_oauth_state')?.value;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || new URL('/api/auth/google/callback', request.url).toString();

  if (googleError) {
    return loginError(
      request,
      googleError === 'access_denied'
        ? 'Google sign-in was cancelled or this Google account is not allowed for this application.'
        : `Google sign-in returned an error (${googleError}). Please try again.`,
    );
  }

  if (!code) {
    return loginError(request, 'Google did not return an authorization code. Please try again.');
  }

  if (!state || !savedState) {
    return loginError(request, 'The Google sign-in session expired or the browser blocked its cookie. Please try again.');
  }

  if (state !== savedState) {
    return loginError(request, 'The Google sign-in request could not be verified. Close other login tabs and try again.');
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return loginError(request, 'Google sign-in is not configured.');

  try {
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
      cache: 'no-store',
    });
    if (!tokenResponse.ok) {
      console.error('Google token exchange failed:', tokenResponse.status);
      return loginError(request, 'Google OAuth configuration is incorrect. Check the production redirect URI and client secret.');
    }
    const tokens = await tokenResponse.json() as { access_token?: string };
    if (!tokens.access_token) throw new Error('Google did not return an access token');

    const userInfoResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
      cache: 'no-store',
    });
    if (!userInfoResponse.ok) {
      console.error('Google user info request failed:', userInfoResponse.status);
      return loginError(request, 'Google account information could not be read. Please try again.');
    }
    const googleUser = await userInfoResponse.json() as GoogleUserInfo;
    const email = googleUser.email?.toLowerCase().trim();
    if (!googleUser.sub || !email || googleUser.email_verified !== true) {
      return loginError(request, 'Google did not return a verified email address.');
    }

    const user = await getOne<{
      id: string;
      email: string;
      full_name: string;
      role: 'ADMIN' | 'OFFICER' | 'VIEWER';
      designation: string | null;
      google_subject: string | null;
      profile_completed_at: string | null;
      }>(
      'SELECT id, email, full_name, role, designation, google_subject, profile_completed_at FROM users WHERE is_active = true AND (google_subject = $1 OR email = $2) LIMIT 1',
      [googleUser.sub, email],
    );

    let activeUser = user;
    if (!activeUser) {
      const created = await getOne<{
        id: string;
        email: string;
        full_name: string;
        role: 'ADMIN' | 'OFFICER' | 'VIEWER';
        designation: string | null;
        google_subject: string | null;
        profile_completed_at: string | null;
      }>(
        `INSERT INTO users (email, password_hash, google_subject, full_name, role, is_active)
         VALUES ($1, $2, $3, $4, 'VIEWER', TRUE)
         ON CONFLICT (email) DO UPDATE SET
           google_subject = COALESCE(users.google_subject, EXCLUDED.google_subject),
           full_name = COALESCE(NULLIF(users.full_name, ''), EXCLUDED.full_name),
           is_active = TRUE,
           updated_at = NOW()
         RETURNING id, email, full_name, role, designation, google_subject, profile_completed_at`,
        [email, crypto.randomBytes(32).toString('hex'), googleUser.sub, googleUser.name || email.split('@')[0]],
      );
      if (!created) return loginError(request, 'Google account could not be created. Please try again.');
      activeUser = created;
    }

    if (!activeUser.google_subject) {
      await query('UPDATE users SET google_subject = $1, updated_at = NOW() WHERE id = $2', [googleUser.sub, activeUser.id]);
    }
    await query(
      'UPDATE site_access_grants SET user_id = $1 WHERE lower(email) = $2 AND user_id IS NULL',
      [activeUser.id, email],
    );

    await setSession({
      id: activeUser.id,
      email: activeUser.email,
      fullName: activeUser.full_name,
      role: activeUser.role,
      designation: activeUser.designation || undefined,
    });
    await updateLastLogin(activeUser.id);

    const destination = activeUser.role === 'VIEWER' && !activeUser.profile_completed_at
      ? '/complete-profile'
      : '/dashboard';
    const response = NextResponse.redirect(new URL(destination, request.url));
    response.cookies.delete('google_oauth_state');
    return response;
  } catch (error: unknown) {
    console.error('Google OAuth callback error:', error);
    const code = (error as { code?: string }).code;
    if (code === '42703' || code === '42P01') {
      return loginError(request, 'The production database is missing the latest migrations. Run all database migrations and redeploy.');
    }
    return loginError(request, 'Google sign-in failed. Please try again.');
  }
}
