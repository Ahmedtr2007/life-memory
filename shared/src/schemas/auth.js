import { z } from 'zod';

/** Common building blocks, reused across schemas. */
export const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email address');
export const passwordSchema = z.string().min(8, 'Password must be at least 8 characters').max(128);

/** POST /api/auth/register */
export const registerSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    displayName: z.string().trim().min(2).max(80).optional(),
  })
  .strict();

/** POST /api/auth/login */
export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, 'Password is required'),
  })
  .strict();

/** POST /api/auth/refresh */
export const refreshSchema = z
  .object({
    refreshToken: z.string().min(1).optional(),
  })
  .strict();
