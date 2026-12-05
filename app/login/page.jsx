'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Lock, Mail, ArrowRight, ShieldCheck, AlertTriangle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Logo } from '@/components/shared/Logo';

export default function LoginPage() {
  const router = useRouter();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  const isSupabaseConfigured = Boolean(
    supabaseUrl &&
      supabaseKey &&
      !supabaseUrl.includes('your-project-ref') &&
      !supabaseKey.includes('your-supabase-anon-key')
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success('Signed in to ServePilot');
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      toast.error(err.message || 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword(e) {
    e.preventDefault();
    if (!email) {
      toast.error('Enter your account email to receive a reset link.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/settings`,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      setResetSent(true);
      toast.success('Password reset instructions sent to your email.');
    } catch (err) {
      toast.error(err.message || 'Failed to send reset link.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#FAF9F6] text-[#111318]">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-[#111318] text-white p-12">
        <div>
          <Logo variant="light" />
        </div>

        <div className="max-w-md space-y-5">
          <p className="text-xs font-medium text-teal-400">
            Restaurant back-office workspace
          </p>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight">
            Your Restaurant. Running Smarter.
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            ServePilot extracts line items from PDFs and photos, matches them against your
            restaurant catalog, flags price spikes, and drafts replenishment orders—with full
            multi-tenant isolation and human-in-the-loop approvals.
          </p>
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
              <p className="text-xs text-slate-400">Tenant Security</p>
              <p className="mt-1 text-sm font-medium text-white">PostgreSQL RLS + Storage</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
              <p className="text-xs text-slate-400">Stock Integrity</p>
              <p className="mt-1 text-sm font-medium text-white">Receipt-Verified Movements</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 text-teal-400" strokeWidth={1.5} />
          <span>Demo environment uses synthetic restaurant &amp; supplier records only.</span>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="flex lg:hidden justify-center">
            <Logo variant="dark" />
          </div>

          <Card>
            <CardHeader className="space-y-1 pb-4">
              <CardTitle className="text-xl font-semibold text-[#111318]">
                {resetMode ? 'Reset your password' : 'Sign in to your restaurant'}
              </CardTitle>
              <CardDescription>
                {resetMode
                  ? 'Enter your email address and we will send you a recovery link.'
                  : 'Access your isolated restaurant workspace with Supabase Auth.'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!isSupabaseConfigured && (
                <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                    Supabase Environment Setup Required
                  </div>
                  <p className="text-amber-800 leading-relaxed">
                    Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
                    <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{' '}
                    <code className="font-mono">.env.local</code> and restart the server.
                  </p>
                </div>
              )}

              {resetMode ? (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="reset-email">Work Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 h-4 w-4 text-[#787c87]" />
                      <Input
                        id="reset-email"
                        type="email"
                        placeholder="manager@restaurant.demo"
                        className="pl-9"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  {resetSent && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
                      Check your inbox for the password reset link.
                    </div>
                  )}

                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? 'Sending...' : 'Send Reset Link'}
                  </Button>

                  <button
                    type="button"
                    onClick={() => {
                      setResetMode(false);
                      setResetSent(false);
                    }}
                    className="w-full text-center text-xs font-medium text-[#575b66] hover:text-[#111318] cursor-pointer"
                  >
                    Back to sign in
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 h-4 w-4 text-[#787c87]" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="hyderabad@servepilot.demo"
                        className="pl-9"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      <button
                        type="button"
                        onClick={() => setResetMode(true)}
                        className="text-xs font-medium text-[#0F766E] hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-2.5 h-4 w-4 text-[#787c87]" />
                      <Input
                        id="password"
                        type="password"
                        placeholder="••••••••"
                        className="pl-9"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <Button type="submit" className="w-full" disabled={loading || !isSupabaseConfigured}>
                    {loading ? 'Signing in...' : 'Sign In'}
                    {!loading && <ArrowRight className="h-4 w-4" />}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          <div className="rounded-xl border border-[#111318]/10 bg-white p-4 text-xs text-[#575b66] space-y-2">
            <p className="font-semibold text-[#111318]">
              Demo Tenant Accounts (for testing RLS isolation)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setEmail('hyderabad@servepilot.demo');
                  setPassword('DemoUser#2026!');
                }}
                className="rounded-lg border border-[#111318]/10 bg-[#FAF9F6] p-2.5 text-left hover:border-[#0F766E] hover:bg-[#0F766E]/5 transition-colors cursor-pointer"
              >
                <p className="font-medium text-[#111318]">Hyderabad Kitchen</p>
                <p className="text-[11px] text-[#787c87] truncate">hyderabad@servepilot.demo</p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail('mumbai@servepilot.demo');
                  setPassword('DemoUser#2026!');
                }}
                className="rounded-lg border border-[#111318]/10 bg-[#FAF9F6] p-2.5 text-left hover:border-[#0F766E] hover:bg-[#0F766E]/5 transition-colors cursor-pointer"
              >
                <p className="font-medium text-[#111318]">Mumbai Kitchen</p>
                <p className="text-[11px] text-[#787c87] truncate">mumbai@servepilot.demo</p>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
