import { z } from 'zod';

export type User = {
  id: number;
  email: string;
  phone_number: string;
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  gender: string;
  profile_pic: string;
  phone_verified: boolean;
  email_verified: boolean;
  vendor: string;
  role: string;
};

export const userDetailsSchema = z.object({
  vendor: z.string(),
  role: z.string(),
  fullname: z.string().nonempty('Fullname is required'),
  gender: z.string().nonempty('Gender is required'),
  phone_number: z
    .string()
    .nonempty('Mobile number is required')
    .length(10, 'Enter valid mobile number'),
  email: z.string().nonempty('Email is required').email('Invalid email format'),
});

export const userPayload = z.object({
  first_name: z.string().nonempty('First name is required'),
  last_name: z.string().nonempty('Last name is required'),
  email: z.string().nonempty('Email is required').email('Invalid email format'),
  phone_number: z
    .string()
    .nonempty('Mobile number is required')
    .length(10, 'Mobile number is invalid'),
  gender: z.string().nonempty('Gender is required'),
});

export type Image = {
  id: number;
  file: string;
  file_name: string;
  file_size: string;
};

export const addUserSchema = z.object({
  email: z.string().email(),
  password: z
    .string()
    .min(5, { message: 'Password must be atleast 5 characters long' }),
  groups: z
    .array(z.object({ values: z.number() }))
    .min(1, { message: 'Atleast one role must be selected' }),
});

export const addUserRoleSchema = z.object({
  role: z
    .string()
    .min(3, { message: 'Role must be atleast 3 characters long' }),
  description: z
    .string()
    .min(5, { message: 'Description must be atleast 5 characters long' }),
});

export type VendorUser = {
  id: number;
  email: string;
  email_verified: boolean;
  is_active: boolean;
  role: string;
  first_name: string;
  last_name: string;
  groups: { id: number; name: string }[];
};
