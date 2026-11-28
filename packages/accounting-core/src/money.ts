/**
 * Exact minor-unit monetary helpers.
 * All accounting amounts are represented as safe integers in minor units
 * (e.g., paise or cents) to prevent IEEE-754 floating-point drift.
 */

export function assertSafeMinorUnits(amountMinor: number, label = 'amountMinor'): void {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(`${label} must be a safe integer (received ${String(amountMinor)})`);
  }
  if (amountMinor < 0) {
    throw new RangeError(`${label} cannot be negative (received ${String(amountMinor)})`);
  }
}

export function sumMinorUnits(amounts: readonly number[]): number {
  let total = 0;
  for (const amount of amounts) {
    assertSafeMinorUnits(amount);
    const next = total + amount;
    if (!Number.isSafeInteger(next)) {
      throw new RangeError('Sum of minor units exceeds safe integer precision');
    }
    total = next;
  }
  return total;
}

export function formatMinorUnits(amountMinor: number, decimals = 2): string {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(`amountMinor must be a safe integer (received ${String(amountMinor)})`);
  }
  const factor = 10 ** decimals;
  const sign = amountMinor < 0 ? '-' : '';
  const abs = Math.abs(amountMinor);
  const major = Math.floor(abs / factor);
  const minor = String(abs % factor).padStart(decimals, '0');
  return `${sign}${major.toLocaleString('en-US')}.${minor}`;
}
