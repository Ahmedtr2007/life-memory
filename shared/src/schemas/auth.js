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

/** PATCH /api/auth/me */
export const updateProfileSchema = z
  .object({
    email: emailSchema.optional(),
    displayName: z.string().trim().min(2, 'Name must be at least 2 characters').max(80).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide at least one field to update',
  });

/** PUT /api/auth/me/password */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
  })
  .strict()
  .refine((value) => value.currentPassword !== value.newPassword, {
    path: ['newPassword'],
    message: 'New password must be different from the current one',
  });

/** DELETE /api/auth/me */
export const deleteAccountSchema = z
  .object({
    password: z.string().min(1, 'Password is required to delete the account'),
  })
  .strict();
