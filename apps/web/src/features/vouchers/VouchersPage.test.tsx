import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../../hooks/useAuth';
import { TenantProvider } from '../../hooks/useTenantContext';
import { VouchersPage } from './VouchersPage';

describe('VouchersPage', () => {
  it('prompts for organisation and entity selection when unauthenticated', () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TenantProvider>
            <MemoryRouter>
              <VouchersPage />
            </MemoryRouter>
          </TenantProvider>
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(
      screen.getByRole('heading', { name: 'Vouchers & Journal Entries' }),
    ).toBeTruthy();
    expect(
      screen.getByText('Select an organisation and legal entity first'),
    ).toBeTruthy();
  });
});
