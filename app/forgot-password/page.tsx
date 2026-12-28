'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { requestPasswordResetAction, resetPasswordWithOtpAction } from '@/app/actions/password-reset';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function ForgotPasswordPage() {
  const [requestState, requestAction, requestPending] = useActionState(requestPasswordResetAction, null);
  const [resetState, resetAction, resetPending] = useActionState(resetPasswordWithOtpAction, null);

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 bg-[#F4F7FB] text-[#2A3547]">
      <div className="text-center mb-6 max-w-md">
        <div className="inline-flex items-center gap-2 bg-[#ECF2FF] text-[#5D87FF] px-3.5 py-1 rounded-full text-xs font-bold border border-[#5D87FF]/20 mb-3 shadow-xs">
          <ShieldCheck className="h-4 w-4" /> Secure Account Recovery
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight">Quality Control Sub-Division</h1>
        <p className="text-xs text-[#5A6A85] mt-1 font-medium">Reset your portal password with a one-time email OTP.</p>
      </div>

      <div className="w-full max-w-md space-y-4">
        <Card className="modernize-card bg-white shadow-xl">
          <CardHeader className="pb-4 border-b border-[#EAEFF4]">
            <CardTitle className="text-lg font-extrabold flex items-center gap-2"><Mail className="h-5 w-5 text-[#5D87FF]" /> Request OTP</CardTitle>
            <CardDescription className="text-xs">Enter the email address linked to your active account.</CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            <form action={requestAction} className="space-y-4">
              {requestState?.error && <Alert variant="destructive" className="bg-[#FDEDE8] border-[#FA896B] text-[#FA896B] py-2 text-xs font-semibold rounded-xl"><AlertCircle className="h-4 w-4" /><AlertDescription>{requestState.error}</AlertDescription></Alert>}
              {requestState?.success && <Alert className="bg-[#E9FBF6] border-[#13DEB9] text-[#087F6A] py-2 text-xs font-semibold rounded-xl"><AlertDescription>{requestState.message}</AlertDescription></Alert>}
              <div className="space-y-1.5">
                <Label htmlFor="reset-email" className="text-xs font-bold">Official Email Address</Label>
                <Input id="reset-email" name="email" type="email" autoComplete="email" placeholder="officer.jamnagar@narmada.gujarat.gov.in" required className="bg-[#F8FAFC] text-xs rounded-xl" />
              </div>
              <Button type="submit" disabled={requestPending} className="w-full bg-[#5D87FF] hover:bg-[#4570EA] text-white font-bold rounded-xl text-xs">{requestPending ? 'Sending OTP...' : 'Send Reset OTP'}</Button>
            </form>
          </CardContent>
        </Card>

        <Card className="modernize-card bg-white shadow-xl">
          <CardHeader className="pb-4 border-b border-[#EAEFF4]">
            <CardTitle className="text-lg font-extrabold flex items-center gap-2"><KeyRound className="h-5 w-5 text-[#5D87FF]" /> Reset Password</CardTitle>
            <CardDescription className="text-xs">Enter the six-digit OTP from your email and choose a new password.</CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            <form action={resetAction} className="space-y-4">
              {resetState?.error && <Alert variant="destructive" className="bg-[#FDEDE8] border-[#FA896B] text-[#FA896B] py-2 text-xs font-semibold rounded-xl"><AlertCircle className="h-4 w-4" /><AlertDescription>{resetState.error}</AlertDescription></Alert>}
              {resetState?.success && <Alert className="bg-[#E9FBF6] border-[#13DEB9] text-[#087F6A] py-2 text-xs font-semibold rounded-xl"><AlertDescription>{resetState.message}</AlertDescription></Alert>}
              <div className="space-y-1.5"><Label htmlFor="verify-email" className="text-xs font-bold">Official Email Address</Label><Input id="verify-email" name="email" type="email" autoComplete="email" required className="bg-[#F8FAFC] text-xs rounded-xl" /></div>
              <div className="space-y-1.5"><Label htmlFor="otp" className="text-xs font-bold">Email OTP</Label><Input id="otp" name="otp" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="123456" required className="bg-[#F8FAFC] text-xs rounded-xl tracking-[0.35em]" /></div>
              <div className="space-y-1.5"><Label htmlFor="reset-new-password" className="text-xs font-bold">New Password</Label><Input id="reset-new-password" name="newPassword" type="password" autoComplete="new-password" minLength={8} required className="bg-[#F8FAFC] text-xs rounded-xl" /><p className="text-[11px] text-[#7C8FAC]">At least 8 characters, including a letter and a number.</p></div>
              <div className="space-y-1.5"><Label htmlFor="reset-confirm-password" className="text-xs font-bold">Confirm New Password</Label><Input id="reset-confirm-password" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required className="bg-[#F8FAFC] text-xs rounded-xl" /></div>
              <Button type="submit" disabled={resetPending} className="w-full bg-[#5D87FF] hover:bg-[#4570EA] text-white font-bold rounded-xl text-xs">{resetPending ? 'Resetting Password...' : 'Reset Password'}</Button>
            </form>
          </CardContent>
        </Card>

        <Button asChild variant="ghost" className="w-full text-xs text-[#5A6A85]"><Link href="/login"><ArrowLeft className="h-4 w-4 mr-2" />Back to Sign In</Link></Button>
      </div>
      <p className="mt-5 text-[10px] text-[#7C8FAC] font-semibold">Use this only for an account you are authorized to manage.</p>
    </div>
  );
}
