import { z } from 'zod';
import type { PermissionsType } from './permissions';

export const SignUpFormSchema = z
  .object({
    code: z.string().min(6, 'Code must be 6 characters'),
    phone_number: z
      .string()
      .min(10, 'Phone number must be at least 10 characters')
      .max(10, 'Phone number must be at most 10 characters'),
    password: z
      .string()
      .min(
        8,
        'Must be combination of 8 letters, uppercase, lowercase, number and special character.',
      )
      .refine(
        (password) => /[A-Z]/.test(password),
        'Password must contain at least one uppercase letter',
      )
      .refine(
        (password) => /[a-z]/.test(password),
        'Password must contain at least one lowercase letter',
      )
      .refine(
        (password) => /[0-9]/.test(password),
        'Password must contain at least one number',
      )
      .refine(
        (password) => /[^A-Za-z0-9]/.test(password),
        'Password must contain at least one special character',
      ),
    confirm_password: z
      .string()
      .min(8, 'Password must be at least 8 characters'),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'Passwords do not match',
    path: ['confirm_password'],
  });

export type SignUpForm = {
  code: string;
  phone_number: string;
  password: string;
  confirm_password: string;
};

export const verifyEmailFormSchema = z.object({
  email: z.string().email(),
  isAgreeTerms: z.boolean().refine((val) => val, {
    message: 'You must agree to the terms and conditions',
  }),
  user_type: z.string(),
});

export type verifyEmailForm = {
  email: string;
  user_type: string;
};

export const SignInFormSchema = z.object({
  username: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export type SignInForm = {
  refresh_token: string;
  access_token: string;
  username: string;
  password: string;
};
export const ResetPasswordFormSchema = z.object({
  email: z.string().email(),
  user_type: z.string(),
});

export type ResetPasswordForm = {
  email: string;
  user_type: string;
  password: string;
};

export const ResetPasswordFormConfirmSchema = z
  .object({
    new_password: z
      .string()
      .min(
        8,
        'Must be combination of 8 letters, uppercase, lowercase, number and special character.',
      )
      .refine(
        (password) => /[A-Z]/.test(password),
        'Password must contain at least one uppercase letter',
      )
      .refine(
        (password) => /[a-z]/.test(password),
        'Password must contain at least one lowercase letter',
      )
      .refine(
        (password) => /[0-9]/.test(password),
        'Password must contain at least one number',
      )
      .refine(
        (password) => /[^A-Za-z0-9]/.test(password),
        'Password must contain at least one special character',
      ),
    confirm_password: z
      .string()
      .min(8, 'Password must be at least 8 characters'),
    uid: z.string(),
    token: z.string(),
    user_type: z.string(),
  })

  .refine((data) => data.new_password === data.confirm_password, {
    message: 'Passwords do not match',
    path: ['confirm_password'],
  });

export type ResetPasswordFormConfirm = {
  new_password: string;
  confirm_password: string;
  uid: string;
  token: string;
  user_type: string;
};

export type LoginResponse = {
  access_token: string;
  refresh_token: string;
  roles: PermissionsType['actions'];
  'vendor-role': 'STAFF' | 'ADMIN';
};
