import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Panel } from '@ledgerx/ui';
import { registerSchema, type RegisterInput } from '@ledgerx/validation';
import { useAuth } from '../../hooks/useAuth';
import { ApiError } from '../../services/apiClient';

export function RegisterPage() {
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
  });

  async function onSubmit(values: RegisterInput): Promise<void> {
    setServerError(null);
    try {
      await registerAccount(values);
      navigate('/modules/administration', { replace: true });
    } catch (error) {
      setServerError(
        error instanceof ApiError ? error.message : 'Unable to register account',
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
              Create your Arthos account
            </h1>
            <p className="text-xs text-slate-500">
              Set up your user identity before creating an organisation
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
                htmlFor="reg-fullname"
                className="block text-xs font-medium text-slate-700"
              >
                Full Name
              </label>
              <input
                id="reg-fullname"
                type="text"
                autoComplete="name"
                {...register('fullName')}
                className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1e3a5f] focus:outline-none"
              />
              {errors.fullName && (
                <p className="mt-1 text-xs text-rose-700">
                  {errors.fullName.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-medium text-slate-700"
              >
                Work Email
              </label>
              <input
                id="reg-email"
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
                htmlFor="reg-password"
                className="block text-xs font-medium text-slate-700"
              >
                Password (min. 8 characters)
              </label>
              <input
                id="reg-password"
                type="password"
                autoComplete="new-password"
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
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </Button>
          </form>

          <p className="mt-4 border-t border-slate-200 pt-4 text-center text-xs text-slate-600">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-medium text-[#1e3a5f] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </Panel>
      </div>
    </div>
  );
}
