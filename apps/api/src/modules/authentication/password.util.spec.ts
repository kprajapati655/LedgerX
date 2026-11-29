import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password.util';

describe('password.util', () => {
  it('hashes and verifies a valid password using scrypt with random salt', async () => {
    const hash1 = await hashPassword('StrongPass!234');
    const hash2 = await hashPassword('StrongPass!234');

    expect(hash1).not.toBe(hash2);
    expect(await verifyPassword('StrongPass!234', hash1)).toBe(true);
    expect(await verifyPassword('WrongPass!234', hash1)).toBe(false);
  });

  it('rejects malformed stored hashes safely', async () => {
    expect(await verifyPassword('anything', 'malformed-hash')).toBe(false);
  });
});
