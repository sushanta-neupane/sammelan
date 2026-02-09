import { z } from 'zod';

export type Coupon = {
  id: number;
  title: string;
  coupon_type: 'PERCENTAGE' | 'FIXED_AMOUNT';
  code: string;
  amount: string;
  usage_limit: number | null;
};

export type CouponDetail = {
  id: number;
  title: string;
  coupon_type: string;
  code: string;
  amount: string;
  allow_free_shipping: boolean;
  start_date: string;
  end_date: string;
  usage_limit: number | null;
  products: { id: number; name: string }[];
  excluded_products: { id: number; name: string }[];
  categories: { id: number; name: string }[];
  excluded_categories: { id: number; name: string }[];
  minimum_spend: string;
  maximum_spend: string;
  used_count: number;
  is_active: boolean;
};

export const couponForm = z
  .object({
    title: z.string().min(3, 'Coupon title must be atleast 3 letters'),
    coupon_type: z.string().min(1, 'Coupon type must be selected'),
    code: z.string().min(4, 'Coupon code must be atleast 4 letters'),
    amount: z.number().min(1, 'Amount is required'),
    allow_free_shipping: z.boolean(),
    start_date: z.date().optional(),
    end_date: z.date().optional(),
    usage_limit: z.number(),
    products: z.array(z.object({ id: z.number(), name: z.string() })),
    excluded_products: z.array(z.object({ id: z.number(), name: z.string() })),
    categories: z.array(z.object({ id: z.number(), name: z.string() })),
    excluded_categories: z.array(
      z.object({ id: z.number(), name: z.string() }),
    ),
    minimum_spend: z.number(),
    maximum_spend: z.number(),
    is_active: z.boolean(),
  })
  .superRefine((data, ctx) => {
    // Check 1: Start date existence
    if (data.start_date === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Start date is required',
        path: ['start_date'],
      });
    }

    // Check 2: End date existence
    if (data.end_date === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'End date is required',
        path: ['end_date'],
      });
    }

    // Check 3: Date order (only if both exist)
    if (data.start_date && data.end_date && data.end_date <= data.start_date) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'End date must be after start date',
        path: ['end_date'],
      });
    }
  });
