'use client';

import { Emblem, Wordmark } from "../components/Brand";
import React, { useCallback, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, User, AlertCircle } from "lucide-react";

async function apiFetch(endpoint: string, options?: any) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
  const res = await fetch(`${baseUrl}${endpoint}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  return res.json();
}

export default function LoginPage() {
  const router = useRouter();

  const [form, setForm] = useState({ username: '', password: '' });
  const [status, setStatus] = useState({ loading: false, error: '' });

  /* ------------------------------------------------------
     🆕 AUTO-REDIRECT IF ALREADY LOGGED IN
  ------------------------------------------------------ */
  useEffect(() => {
    async function checkSession() {
      try {
        const me = await apiFetch("/auth/me");

        if (me?.user) {
          const role = me.user.role;
          router.replace(role === 'admin' ? '/admin' : '/dashboard');
        }
      } catch {}
    }
    checkSession();
  }, [router]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleLogin = useCallback(async () => {
    setStatus({ loading: true, error: '' });

    try {
      const response = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify(form),
      });

      if (response.error) {
        setStatus({ loading: false, error: response.error });
        return;
      }

      const role = response?.user?.role;
      router.push(role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      console.error('Login error:', err);
      setStatus({
        loading: false,
        error: 'Unexpected server error. Please try again.',
      });
    }
  }, [form, router]);

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleLogin();
  };

  return (
    <div className="min-h-screen flex items-center justify-center text-ink p-4">
      {/* Login Card */}
      <div className="w-full max-w-md">
        <div className="panel overflow-hidden">
          {/* Header */}
          <div className="relative h-32 lit-head border-b border-line">
            <Wordmark className="h-8 absolute top-5 left-1/2 -translate-x-1/2" />

            <div className="absolute -bottom-10 left-1/2 -translate-x-1/2">
              <div className="p-2.5 rounded-[22px] bg-panel border border-line">
                <Emblem className="h-20 max-w-none" />
              </div>
            </div>
          </div>

          {/* Body */}
          <div className="p-8 pt-16">
            <h1 className="display text-4xl text-center mb-2">Welcome back</h1>
            <p className="text-center text-muted mb-8">Sign in to continue your journey</p>

            {/* USERNAME */}
            <div className="space-y-4">
              <div>
                <label htmlFor="username" className="text-sm font-semibold text-muted flex items-center gap-2 mb-1.5">
                  Username
                </label>
                <div className="relative">
                  <input
                    id="username"
                    name="username"
                    autoComplete="username"
                    value={form.username}
                    onChange={handleChange}
                    onKeyPress={handleKeyPress}
                    placeholder="Enter your username"
                    className="field w-full p-4 pl-12"
                  />
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-faint" />
                </div>
              </div>

              {/* PASSWORD */}
              <div>
                <label htmlFor="password" className="text-sm font-semibold text-muted flex items-center gap-2 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    value={form.password}
                    onChange={handleChange}
                    onKeyPress={handleKeyPress}
                    placeholder="Enter your password"
                    className="field w-full p-4 pl-12"
                  />
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-faint" />
                </div>
              </div>

              {/* ERROR */}
              {status.error && (
                <div role="alert" className="note-alert flex items-start gap-3 p-4">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold">Login failed</p>
                    <p className="text-sm text-ink mt-0.5">{status.error}</p>
                  </div>
                </div>
              )}

              {/* LOGIN BUTTON */}
              <button
                onClick={handleLogin}
                disabled={status.loading}
                className="btn btn-primary w-full py-4 text-lg"
              >
                {status.loading ? 'Signing in…' : 'Sign in'}
              </button>
            </div>

            {/* REGISTER LINK */}
            <p className="mt-8 text-center text-sm text-muted">
              Don't have an account?{' '}
              <a href="/register" className="font-semibold text-sea underline underline-offset-4 hover:text-ink">Register now</a>
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-faint flex justify-center gap-2">
          <Lock className="w-3 h-3" /> Your connection is secure and encrypted
        </p>
      </div>
    </div>
  );
}
