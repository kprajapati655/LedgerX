import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('renders the LedgerX Phase 0 foundation placeholder', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'LedgerX' })).toBeTruthy();
  });
});
