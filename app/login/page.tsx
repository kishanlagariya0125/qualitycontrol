'use client';

import React, { useActionState } from 'react';
import { loginAction } from '@/app/actions/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ShieldCheck, Building2, Lock, Mail, KeyRound } from 'lucide-react';

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(loginAction, null);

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
            {state?.error && (
              <Alert variant="destructive" className="bg-[#FDEDE8] border-[#FA896B] text-[#FA896B] py-2 text-xs font-semibold rounded-xl">
                <AlertDescription>{state.error}</AlertDescription>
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
                  defaultValue="system"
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

          {/* Demo Login Shortcuts */}
          <div className="mt-6 pt-4 border-t border-[#EAEFF4] text-xs">
            <div className="font-bold text-[#5D87FF] mb-2 flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 text-[#5D87FF]" /> Demo Credentials (Password: <code className="text-[#FA896B] font-bold">system</code>)
            </div>
            <div className="space-y-1.5 text-[11px] text-[#2A3547] bg-[#ECF2FF]/60 p-3 rounded-xl border border-[#5D87FF]/20">
              <div className="flex justify-between">
                <span className="text-[#5A6A85]">Officer (Full Access):</span>
                <span className="font-mono font-bold text-[#5D87FF]">officer.jamnagar@narmada.gujarat.gov.in</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5A6A85]">Admin:</span>
                <span className="font-mono font-bold text-[#5D87FF]">admin@narmada.gujarat.gov.in</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5A6A85]">Viewer (Read Only):</span>
                <span className="font-mono font-bold text-[#5D87FF]">viewer.jamnagar@narmada.gujarat.gov.in</span>
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="text-center justify-center text-[10px] text-[#7C8FAC] border-t border-[#EAEFF4] py-3 font-semibold">
          Quality Control Sub-Division, Jamnagar • Government of Gujarat
        </CardFooter>
      </Card>
    </div>
  );
}
