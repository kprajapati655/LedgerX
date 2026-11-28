import { z } from 'zod';

export const nonEmptyStringSchema = z.string().trim().min(1, 'Value is required');

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format');

export const currencyCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, 'Currency code must be a 3-letter ISO 4217 code');

export const nonNegativeMinorUnitSchema = z
  .number()
  .int('Amount must be an integer in minor units')
  .min(0, 'Amount cannot be negative')
  .refine(Number.isSafeInteger, 'Amount exceeds safe integer precision');

export { z };
