import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('renders the LedgerX application shell, primary navigation, and Home Dashboard', () => {
    render(<App />);

    expect(screen.getByText('LedgerX')).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Primary navigation' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Home Dashboard' })).toBeTruthy();
    expect(screen.getByText('No Organisation Configured')).toBeTruthy();
  });
});
