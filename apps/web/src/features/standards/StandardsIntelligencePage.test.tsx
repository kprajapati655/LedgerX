import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../../hooks/useAuth';
import { TenantProvider } from '../../hooks/useTenantContext';
import { StandardsIntelligencePage } from './StandardsIntelligencePage';

describe('StandardsIntelligencePage', () => {
  it('renders starter standards catalogue with explicit IDENTIFIED source status', () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TenantProvider>
            <MemoryRouter>
              <StandardsIntelligencePage />
            </MemoryRouter>
          </TenantProvider>
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(
      screen.getByRole('heading', { name: 'Standards Intelligence' }),
    ).toBeTruthy();
    expect(
      screen.getByText('IAS 16 — Property, Plant and Equipment'),
    ).toBeTruthy();
    expect(screen.getAllByText('IDENTIFIED').length).toBeGreaterThan(0);
  });
});
