'use server';

import bcrypt from 'bcryptjs';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';
import { getOne, query, transaction } from '@/lib/db';
import { passwordResetRequestSchema, passwordResetSchema } from '@/lib/validations';
import type { ActionState } from '@/lib/types';

const genericMessage = 'If an active account exists for that email, a password reset OTP has been sent.';

function otpHash(otp: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error('AUTH_SECRET is not configured');
  return createHmac('sha256', secret).update(otp).digest('hex');
}

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  })[character] || character);
}

async function sendPasswordResetEmail(email: string, fullName: string, otp: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.PASSWORD_RESET_FROM_EMAIL;
  if (!apiKey || !from) {
    throw new Error('RESEND_API_KEY and PASSWORD_RESET_FROM_EMAIL must be configured');
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: 'Quality Control System password reset OTP',
      html: `<p>Hello ${escapeHtml(fullName)},</p><p>Your password reset OTP is:</p><p style="font-size: 24px; font-weight: bold; letter-spacing: 4px">${otp}</p><p>This OTP expires in 10 minutes and can be used only once. If you did not request this, you can ignore this email.</p>`,
      text: `Your Quality Control System password reset OTP is ${otp}. It expires in 10 minutes and can be used only once.`,
    }),
    cache: 'no-store',
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Resend rejected the email: ${response.status} ${detail}`);
  }
}

export async function requestPasswordResetAction(
  _prevState: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  const validation = passwordResetRequestSchema.safeParse({
    email: String(formData.get('email') ?? '').toLowerCase().trim(),
  });

  if (!validation.success) return { error: validation.error.issues[0].message };

  const email = validation.data.email;
  const user = await getOne<{ id: string; email: string; full_name: string }>(
    'SELECT id, email, full_name FROM users WHERE email = $1 AND is_active = true',
    [email],
  );

  if (!user) return { success: true, message: genericMessage };

  try {
    const recentlyRequested = await getOne<{ id: string }>(
      "SELECT id FROM password_reset_otps WHERE user_id = $1 AND created_at > NOW() - INTERVAL '60 seconds' LIMIT 1",
      [user.id],
    );
    if (recentlyRequested) return { success: true, message: genericMessage };

    const otp = String(randomInt(100000, 1000000));
    await query('UPDATE password_reset_otps SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL', [user.id]);
    await query(
      'INSERT INTO password_reset_otps (user_id, otp_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL \'10 minutes\')',
      [user.id, otpHash(otp)],
    );
    await sendPasswordResetEmail(user.email, user.full_name, otp);
    return { success: true, message: genericMessage };
  } catch (error: unknown) {
    console.error('Password reset request error:', error);
    await query('UPDATE password_reset_otps SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL', [user.id]).catch(() => undefined);
    return process.env.NODE_ENV === 'development'
      ? { error: 'Password reset email could not be sent. Check the Resend configuration.' }
      : { success: true, message: genericMessage };
  }
}

export async function resetPasswordWithOtpAction(
  _prevState: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  const validation = passwordResetSchema.safeParse({
    email: String(formData.get('email') ?? '').toLowerCase().trim(),
    otp: String(formData.get('otp') ?? '').trim(),
    newPassword: String(formData.get('newPassword') ?? ''),
    confirmPassword: String(formData.get('confirmPassword') ?? ''),
  });

  if (!validation.success) return { error: validation.error.issues[0].message };

  try {
    const result = await transaction(async ({ getOne: txGetOne, query: txQuery }) => {
      const reset = await txGetOne<{
        id: string;
        user_id: string;
        otp_hash: string;
        attempts: number;
        expires_at: string;
      }>(
        `SELECT r.id, r.user_id, r.otp_hash, r.attempts, r.expires_at
         FROM password_reset_otps r
         JOIN users u ON u.id = r.user_id
         WHERE u.email = $1 AND u.is_active = true AND r.used_at IS NULL
         ORDER BY r.created_at DESC
         LIMIT 1
         FOR UPDATE`,
        [validation.data.email],
      );

      if (!reset) return { error: 'The OTP is invalid or has expired.' };
      if (new Date(reset.expires_at).getTime() <= Date.now()) {
        await txQuery('UPDATE password_reset_otps SET used_at = NOW() WHERE id = $1', [reset.id]);
        return { error: 'The OTP is invalid or has expired.' };
      }
      if (reset.attempts >= 5) {
        await txQuery('UPDATE password_reset_otps SET used_at = NOW() WHERE id = $1', [reset.id]);
        return { error: 'Too many incorrect attempts. Request a new OTP.' };
      }

      const suppliedHash = Buffer.from(otpHash(validation.data.otp), 'utf8');
      const storedHash = Buffer.from(reset.otp_hash, 'utf8');
      if (suppliedHash.length !== storedHash.length || !timingSafeEqual(suppliedHash, storedHash)) {
        await txQuery('UPDATE password_reset_otps SET attempts = attempts + 1 WHERE id = $1', [reset.id]);
        return { error: 'The OTP is invalid or has expired.' };
      }

      const passwordHash = await bcrypt.hash(validation.data.newPassword, 12);
      await txQuery('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [passwordHash, reset.user_id]);
      await txQuery('UPDATE password_reset_otps SET used_at = NOW() WHERE id = $1', [reset.id]);
      return { success: true };
    });

    return result.success ? { success: true, message: 'Password reset successfully. You can now sign in.' } : { error: result.error };
  } catch (error: unknown) {
    console.error('Password reset completion error:', error);
    return { error: 'Password could not be reset. Please request a new OTP.' };
  }
}
