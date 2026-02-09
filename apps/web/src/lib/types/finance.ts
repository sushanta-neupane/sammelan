import { z } from 'zod';

export type PayoutRequest = {
  id: number;
  status: string;
  amount: string;
  created_at: string;
  remarks: string;
  created_by: string;
};

export type VendorEarnings = {
  id: number;
  cod: string;
  prepaid: string;
  shipping: string;
  revenue: string;
  total: string;
  vendor_email: string;
  vendor_logo: {
    id: number;
    file: string;
    file_name: string;
    file_size: string;
  } | null;
  commission_rate: number;
  settle: boolean;
};

export type VendorIncome = {
  id: number;
  created_at: string;
  transaction: string;
  remarks: string;
  added: string;
  reduced: string;
  balance: string;
};
export const payoutRequestSchema = z.object({
  amount: z
    .string()
    .refine((val) => !Number.isNaN(Number(val)) && Number(val) > 0, {
      message: 'Enter a valid amount',
    }),
  remarks: z.string().optional(),
  payout_type: z.string(),
});

export type PayoutRequestForm = {
  amount: string;
  remarks?: string;
  payout_type: string;
};
