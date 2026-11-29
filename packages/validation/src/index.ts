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

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid email is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must not exceed 128 characters'),
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const createOrganisationSchema = z.object({
  name: z.string().trim().min(2, 'Organisation name must be at least 2 characters').max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must contain lowercase letters, numbers, and hyphens')
    .min(2)
    .max(64),
});

export const accountingFrameworkSchema = z.enum(['IFRS', 'IND_AS', 'US_GAAP']);

export const createEntitySchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{2,24}$/, 'Code must be 2–24 alphanumeric, underscore, or hyphen characters'),
  name: z.string().trim().min(2, 'Entity name is required').max(120),
  legalName: z.string().trim().min(2, 'Legal name is required').max(180),
  accountingFramework: accountingFrameworkSchema,
  legalJurisdiction: z.string().trim().min(2, 'Legal jurisdiction is required').max(64),
  baseCurrency: currencyCodeSchema,
});

export const createBranchSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{2,24}$/, 'Branch code must be 2–24 alphanumeric, underscore, or hyphen characters'),
  name: z.string().trim().min(2, 'Branch name is required').max(120),
  isHeadOffice: z.boolean().default(false),
});

export const createFinancialYearSchema = z
  .object({
    label: z.string().trim().min(4, 'Label is required (e.g., FY 2026-27)').max(40),
    startDate: isoDateSchema,
    endDate: isoDateSchema,
  })
  .refine((data) => data.endDate > data.startDate, {
    message: 'End date must be after start date',
    path: ['endDate'],
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateOrganisationInput = z.infer<typeof createOrganisationSchema>;
export type CreateEntityInput = z.infer<typeof createEntitySchema>;
export type CreateBranchInput = z.infer<typeof createBranchSchema>;
export type CreateFinancialYearInput = z.infer<typeof createFinancialYearSchema>;

export { z };
