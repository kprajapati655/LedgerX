import { describe, expect, it } from 'vitest';
import { decryptSensitiveValue, encryptSensitiveValue } from './encryption.util';

describe('AES-256-GCM encryption utility', () => {
  const secret = 'test-production-encryption-key-32bytes';

  it('encrypts and decrypts sensitive values deterministically with auth tag', () => {
    const encrypted = encryptSensitiveValue('27AAACH1234A1Z5', secret);
    expect(encrypted.split(':')).toHaveLength(3);
    expect(decryptSensitiveValue(encrypted, secret)).toBe('27AAACH1234A1Z5');
  });

  it('rejects tampered ciphertext', () => {
    const encrypted = encryptSensitiveValue('sensitive-token', secret);
    const parts = encrypted.split(':');
    const tampered = `${parts[0]}:${parts[1]}:00${parts[2]!.slice(2)}`;
    expect(() => decryptSensitiveValue(tampered, secret)).toThrow();
  });
});
