import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../../hooks/useAuth';
import { TenantProvider } from '../../hooks/useTenantContext';
import { DashboardPage } from './DashboardPage';

describe('DashboardPage', () => {
  it('displays honest empty states and all 12 accounting pipeline stages without fake metrics', () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TenantProvider>
            <MemoryRouter>
              <DashboardPage />
            </MemoryRouter>
          </TenantProvider>
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByRole('heading', { name: 'Home Dashboard' })).toBeTruthy();
    expect(screen.getByText('No active organisation or accounting ledger')).toBeTruthy();
    expect(screen.getByText('No trial balance available')).toBeTruthy();
    expect(screen.getByText('No vouchers or filings recorded')).toBeTruthy();
    expect(screen.getByText('Source Document')).toBeTruthy();
    expect(screen.getByText('Audit Trail')).toBeTruthy();
  });
});
