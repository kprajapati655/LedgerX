import { describe, expect, it } from 'vitest';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('returns operational status for ledgerx-api', () => {
    const controller = new HealthController();
    const result = controller.getHealth();

    expect(result.status).toBe('ok');
    expect(result.service).toBe('ledgerx-api');
    expect(result.version).toBe('0.1.0');
    expect(Number.isNaN(Date.parse(result.timestamp))).toBe(false);
  });
});
