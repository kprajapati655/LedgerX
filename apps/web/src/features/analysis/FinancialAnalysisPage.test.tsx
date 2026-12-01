import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../../hooks/useAuth';
import { TenantProvider } from '../../hooks/useTenantContext';
import { FinancialAnalysisPage } from './FinancialAnalysisPage';

describe('FinancialAnalysisPage', () => {
  it('renders setup prompt when no organisation or entity is active', () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TenantProvider>
            <MemoryRouter>
              <FinancialAnalysisPage />
            </MemoryRouter>
          </TenantProvider>
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(
      screen.getByRole('heading', { name: 'Financial & Management Analysis' }),
    ).toBeTruthy();
    expect(
      screen.getByText('Select an organisation and legal entity first'),
    ).toBeTruthy();
  });
});
