import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Panel } from '@ledgerx/ui';
import { loginSchema, type LoginInput } from '@ledgerx/validation';
import { useAuth } from '../../hooks/useAuth';
import { ApiError } from '../../services/apiClient';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(values: LoginInput): Promise<void> {
    setServerError(null);
    try {
      await login(values);
      navigate('/', { replace: true });
    } catch (error) {
      setServerError(
        error instanceof ApiError ? error.message : 'Unable to sign in',
      );
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <img
            src="/arthos-logo.png"
            alt="Arthos Finance OS"
            className="h-24 w-auto rounded-lg shadow-sm"
          />
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-900">
              Sign in to Arthos
            </h1>
            <p className="text-xs text-slate-500">
              Enterprise Accounting, Reporting &amp; Compliance
            </p>
          </div>
        </div>

        <Panel>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {serverError && (
              <div
                role="alert"
                className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
              >
                {serverError}
              </div>
            )}

            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-medium text-slate-700"
              >
                Work Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                {...register('email')}
                className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1e3a5f] focus:outline-none"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-rose-700">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-slate-700"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                {...register('password')}
                className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1e3a5f] focus:outline-none"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-rose-700">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <p className="mt-4 border-t border-slate-200 pt-4 text-center text-xs text-slate-600">
            Need an account?{' '}
            <Link
              to="/register"
              className="font-medium text-[#1e3a5f] hover:underline"
            >
              Create an account
            </Link>
          </p>
        </Panel>
      </div>
    </div>
  );
}
