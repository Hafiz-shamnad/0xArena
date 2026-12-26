"use client";

import { Emblem, Wordmark } from "../components/Brand";
import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { User, Mail, Lock, UserPlus, AlertCircle, Loader2 } from "lucide-react";

// API Helper
async function apiFetch(endpoint: string, options?: any) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
  const res = await fetch(`${baseUrl}${endpoint}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });
  return res.json();
}

export default function RegisterPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
  });

  const [status, setStatus] = useState({
    loading: false,
    error: '',
  });

  const updateForm = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }, []);

  const validate = useCallback(() => {
    if (form.username.trim().length < 3) return 'Username must be at least 3 characters';
    if (!/\S+@\S+\.\S+/.test(form.email)) return 'Enter a valid email address';
    if (form.password.length < 6) return 'Password must be at least 6 characters';
    return null;
  }, [form]);

  const handleRegister = useCallback(async () => {
    const error = validate();
    if (error) {
      setStatus({ loading: false, error });
      return;
    }

    setStatus({ loading: true, error: '' });

    try {
      const response = await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify(form),
      });

      if (response.error) {
        setStatus({ loading: false, error: response.error });
        return;
      }

      router.push('/dashboard');
    } catch (err) {
      console.error('Registration error:', err);
      setStatus({
        loading: false,
        error: 'Server error. Try again later.',
      });
    }
  }, [form, validate, router]);

  return (
    <div className="min-h-screen flex items-center justify-center text-ink p-4">
      {/* Card */}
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

          <div className="p-8 pt-16">
            {/* Title */}
            <div className="text-center mb-8">
              <h1 className="display text-4xl">Create account</h1>
              <p className="text-muted mt-2">Join the hacking battlefield</p>
            </div>

            {/* Username */}
            <div className="mb-5">
              <label htmlFor="username" className="text-sm font-semibold text-muted flex items-center gap-2 mb-2">
                Username
              </label>
              <div className="relative">
                <input
                  id="username"
                  name="username"
                  autoComplete="username"
                  value={form.username}
                  onChange={updateForm}
                  placeholder="Choose a username"
                  className="field w-full p-4 pl-12"
                />
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-faint" />
              </div>
            </div>

            {/* Email */}
            <div className="mb-5">
              <label htmlFor="email" className="text-sm font-semibold text-muted flex items-center gap-2 mb-2">
                Email
              </label>
              <div className="relative">
                <input
                  id="email"
                  name="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={updateForm}
                  placeholder="Enter your email"
                  className="field w-full p-4 pl-12"
                />
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-faint" />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="text-sm font-semibold text-muted flex items-center gap-2 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  value={form.password}
                  onChange={updateForm}
                  placeholder="Create a strong password"
                  className="field w-full p-4 pl-12"
                />
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-faint" />
              </div>
            </div>

            {/* Error */}
            {status.error && (
              <div role="alert" className="note-alert mt-5 flex items-start gap-3 p-4">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold">Registration failed</p>
                  <p className="text-sm text-ink mt-0.5">{status.error}</p>
                </div>
              </div>
            )}

            {/* Submit button */}
            <button
              onClick={handleRegister}
              disabled={status.loading}
              className="btn btn-primary w-full py-4 mt-6 text-lg"
            >
              {status.loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Creating account…
                </>
              ) : (
                <>
                  <UserPlus className="w-5 h-5" />
                  Create account
                </>
              )}
            </button>

            {/* Login Link */}
            <div className="mt-8 text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2">
                <p className="text-sm text-muted">Already have an account?</p>
                <a
                  href="/login"
                  className="text-sm font-semibold text-sea underline underline-offset-4 hover:text-ink"
                >
                  Sign in
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Security Note */}
        <div className="mt-6 text-center">
          <p className="text-xs text-faint flex items-center justify-center gap-2">
            <Lock className="w-3 h-3" />
            Your data is encrypted & protected
          </p>
        </div>
      </div>
    </div>
  );
}
