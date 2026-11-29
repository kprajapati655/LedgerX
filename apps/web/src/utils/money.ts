/**
 * Parses a decimal string (up to 2 decimal places) into exact integer minor units
 * without IEEE-754 floating-point multiplication.
 */
export function parseMajorToMinor(value: string): number {
  const trimmed = value.trim();
  if (!trimmed) return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return NaN;
  }
  const [majorPart = '0', minorPart = ''] = trimmed.split('.');
  const paddedMinor = minorPart.padEnd(2, '0');
  return Number(majorPart) * 100 + Number(paddedMinor);
}

export function formatMinor(amountMinor: number): string {
  const sign = amountMinor < 0 ? '-' : '';
  const abs = Math.abs(amountMinor);
  const major = Math.floor(abs / 100);
  const minor = String(abs % 100).padStart(2, '0');
  return `${sign}${major.toLocaleString('en-US')}.${minor}`;
}
