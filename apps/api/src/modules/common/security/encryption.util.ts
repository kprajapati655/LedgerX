import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';

function deriveKey(rawSecret: string): Buffer {
  return createHash('sha256').update(rawSecret, 'utf8').digest();
}

export function encryptSensitiveValue(
  plaintext: string,
  secret = process.env.ENCRYPTION_KEY ?? 'ledgerx-dev-encryption-key-change-me',
): string {
  const key = deriveKey(secret);
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSensitiveValue(
  ciphertext: string,
  secret = process.env.ENCRYPTION_KEY ?? 'ledgerx-dev-encryption-key-change-me',
): string {
  const parts = ciphertext.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted payload format');
  }
  const [ivHex, tagHex, dataHex] = parts;
  const key = deriveKey(secret);
  const decipher = createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(ivHex!, 'hex'),
  );
  decipher.setAuthTag(Buffer.from(tagHex!, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex!, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}
