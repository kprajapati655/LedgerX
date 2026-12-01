import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../../hooks/useAuth';
import { TenantProvider } from '../../hooks/useTenantContext';
import { LearningAcademyPage } from './LearningAcademyPage';

describe('LearningAcademyPage', () => {
  it('renders sign-in prompt when unauthenticated', () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TenantProvider>
            <MemoryRouter>
              <LearningAcademyPage />
            </MemoryRouter>
          </TenantProvider>
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(
      screen.getByRole('heading', { name: 'Commerce Learning Academy' }),
    ).toBeTruthy();
    expect(
      screen.getByText('Sign in to access Commerce Learning Academy'),
    ).toBeTruthy();
  });
});
