import { z } from 'zod';
import type { Image } from './user';

export const vendorProfileSchema = z.object({
  logo: z
    .object({
      id: z.number(),
      file: z.string().url(),
      file_name: z.string(),
      file_size: z.string(),
    })
    .nullable(),
  cover_image: z
    .object({
      id: z.number(),
      file: z.string().url(),
      file_name: z.string(),
      file_size: z.string(),
    })
    .nullable()
    .optional(),
  business_name: z.string({ message: 'Business name is required.' }),
  short_description: z.string().optional(),
  store_name: z.string({ message: 'Store name is required.' }),
  store_name_np: z.string().optional(),
  business_address: z.string().optional(),
  pickup_address: z.string().optional(),
  bank_account: z.string().optional(),
  bank_name: z.string().optional(),
  nearest_branch: z.string({ message: 'Nearest branch is required' }),
  api_token: z.string().optional(),
  bank_cheque_doc: z
    .object({
      id: z.number(),
      file: z.string().url(),
      file_name: z.string(),
      file_size: z.string(),
    })
    .nullable()
    .optional(),
  company_reg: z
    .object({
      id: z.number(),
      file: z.string().url(),
      file_name: z.string(),
      file_size: z.string(),
    })
    .nullable()
    .optional(),
});

export type Vendor = {
  id: number;
  slug: string;
  logo: Image | null;
  cover_image: Image | null;
  short_description: string;
  business_name: string;
  store_name: string;
  store_name_np: string;
  business_address: string;
  pickup_address: string;
  nearest_branch: string | null;
  api_token: string | null;
  bank_account: string;
  bank_name: string;
  bank_cheque_doc: Image | null;
  company_reg: Image | null;
  is_verified: 'True' | 'False' | 'None' | 'Reverify';
  completion_status: {
    basic_info: {
      status: boolean;
      missing_fields: string[];
    };
    shipping_info: {
      status: boolean;
      missing_fields: string[];
    };
    bank_info: {
      status: boolean;
      missing_fields: string[];
    };
    business_info: {
      status: boolean;
      missing_fields: string[];
    };
  };
};

export type MultiOptions = {
  vgroups: { id: number; name: string }[];
  measurement: { id: number; title: string }[];
  products: { id: number; name: string }[];
  categories: { id: number; title: string }[];
};

export type NCMShippingAddress = {
  city: string;
  district: string;
}[];
