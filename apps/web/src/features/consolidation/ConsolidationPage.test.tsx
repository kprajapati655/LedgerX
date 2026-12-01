import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../../hooks/useAuth';
import { TenantProvider } from '../../hooks/useTenantContext';
import { ConsolidationPage } from './ConsolidationPage';

describe('ConsolidationPage', () => {
  it('renders setup prompt when no organisation is active', () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TenantProvider>
            <MemoryRouter>
              <ConsolidationPage />
            </MemoryRouter>
          </TenantProvider>
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(
      screen.getByRole('heading', {
        name: 'Multi-Entity Consolidation & Global Capabilities',
      }),
    ).toBeTruthy();
    expect(screen.getByText('Select an organisation first')).toBeTruthy();
  });
});
