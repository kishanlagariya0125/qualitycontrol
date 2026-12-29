'use client';

import React, { Suspense, useActionState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { loginAction } from '@/app/actions/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ShieldCheck, Building2, Lock, Mail } from 'lucide-react';

function LoginPageContent() {
  const [state, formAction, isPending] = useActionState(loginAction, null);
  const searchParams = useSearchParams();
  const oauthError = searchParams.get('error');

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 bg-[#F4F7FB] text-[#2A3547]">
      {/* Government Branding Header */}
      <div className="text-center mb-6 max-w-md">
        <div className="inline-flex items-center gap-2 bg-[#ECF2FF] text-[#5D87FF] px-3.5 py-1 rounded-full text-xs font-bold border border-[#5D87FF]/20 mb-3 shadow-xs">
          <ShieldCheck className="h-4 w-4 text-[#5D87FF]" />
          Narmada Water Resources Dept.
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#2A3547]">
          Quality Control Sub-Division
        </h1>
        <p className="text-xs text-[#5A6A85] mt-1 font-medium">
          Jamnagar, Gujarat • Site Inspection & Monitoring System
        </p>
      </div>

      <Card className="w-full max-w-md modernize-card bg-white shadow-xl">
        <CardHeader className="space-y-1 text-center pb-4 border-b border-[#EAEFF4]">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-[#5D87FF] text-white flex items-center justify-center font-bold shadow-md mb-2">
            <Building2 className="h-7 w-7" />
          </div>
          <CardTitle className="text-xl font-extrabold text-[#2A3547]">Officer Portal Access</CardTitle>
          <CardDescription className="text-[#5A6A85] text-xs font-medium">
            Enter authorized credentials to access site monitoring records
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <form action={formAction} className="space-y-4">
            {(state?.error || oauthError) && (
              <Alert variant="destructive" className="bg-[#FDEDE8] border-[#FA896B] text-[#FA896B] py-2 text-xs font-semibold rounded-xl">
                <AlertDescription>{state?.error || oauthError}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-bold text-[#2A3547]">
                Official Email Address
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-[#7C8FAC]" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="officer.jamnagar@narmada.gujarat.gov.in"
                  defaultValue="officer.jamnagar@narmada.gujarat.gov.in"
                  required
                  className="pl-9 bg-[#F8FAFC] border-[#EAEFF4] text-[#2A3547] text-xs rounded-xl focus:border-[#5D87FF]"
                />
              </div>
              <div className="flex justify-end">
                <Link href="/forgot-password" className="text-[11px] font-semibold text-[#5D87FF] hover:underline">Forgot password?</Link>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs font-bold text-[#2A3547]">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-[#7C8FAC]" />
                <Input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="••••••••"
                  required
                  className="pl-9 bg-[#F8FAFC] border-[#EAEFF4] text-[#2A3547] text-xs rounded-xl focus:border-[#5D87FF]"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={isPending}
              className="w-full bg-[#5D87FF] hover:bg-[#4570EA] text-white font-bold shadow-md py-2.5 rounded-xl text-xs"
            >
              {isPending ? 'Authenticating...' : 'Sign In to Portal'}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3 text-[10px] font-semibold text-[#7C8FAC]">
            <div className="h-px flex-1 bg-[#EAEFF4]" />
            OR
            <div className="h-px flex-1 bg-[#EAEFF4]" />
          </div>
          <a href="/api/auth/google" className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#D9E1EC] bg-white text-xs font-bold text-[#2A3547] transition-colors hover:bg-[#F8FAFC]">
            <span className="text-base font-extrabold text-[#4285F4]">G</span> Continue with Google
          </a>

        </CardContent>
        <CardFooter className="text-center justify-center text-[10px] text-[#7C8FAC] border-t border-[#EAEFF4] py-3 font-semibold">
          Quality Control Sub-Division, Jamnagar • Government of Gujarat
        </CardFooter>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F4F7FB]" />}>
      <LoginPageContent />
    </Suspense>
  );
}
