'use client';

import React, { useActionState } from 'react';
import { KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react';
import { changePasswordAction } from '@/app/actions/auth';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function ChangePasswordForm() {
  const [state, formAction, isPending] = useActionState(changePasswordAction, null);

  return (
    <Card className="modernize-card">
      <CardHeader className="pb-3 border-b border-[#EAEFF4]">
        <CardTitle className="text-base font-bold text-[#2A3547] flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[#5D87FF]" /> Change Password
        </CardTitle>
        <CardDescription className="text-xs text-[#5A6A85]">
          Update the password for your current officer account.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <form action={formAction} className="space-y-3.5">
          {state?.error && (
            <Alert variant="destructive" className="bg-[#FDEDE8] border-[#FA896B] text-[#FA896B] py-2 text-xs font-semibold rounded-xl">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}

          {state?.success && (
            <Alert className="bg-[#E9FBF6] border-[#13DEB9] text-[#087F6A] py-2 text-xs font-semibold rounded-xl">
              <ShieldCheck className="h-4 w-4" />
              <AlertDescription>Password changed successfully.</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="currentPassword" className="text-xs font-bold text-[#2A3547]">Current Password</Label>
            <div className="relative">
              <LockKeyhole className="absolute left-3 top-2.5 h-4 w-4 text-[#7C8FAC]" />
              <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required className="pl-9 bg-[#F8FAFC] border-[#EAEFF4] text-[#2A3547] text-xs rounded-xl focus:border-[#5D87FF]" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="newPassword" className="text-xs font-bold text-[#2A3547]">New Password</Label>
            <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" minLength={8} required className="bg-[#F8FAFC] border-[#EAEFF4] text-[#2A3547] text-xs rounded-xl focus:border-[#5D87FF]" />
            <p className="text-[11px] text-[#7C8FAC]">Use at least 8 characters, including a letter and a number.</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword" className="text-xs font-bold text-[#2A3547]">Confirm New Password</Label>
            <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required className="bg-[#F8FAFC] border-[#EAEFF4] text-[#2A3547] text-xs rounded-xl focus:border-[#5D87FF]" />
          </div>

          <Button type="submit" disabled={isPending} className="w-full bg-[#5D87FF] hover:bg-[#4570EA] text-white font-bold shadow-md rounded-xl text-xs">
            {isPending ? 'Changing Password...' : 'Change Password'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
