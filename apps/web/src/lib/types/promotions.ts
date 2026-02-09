import { z } from 'zod';

export const ProgramFormSchema = z.object({
  id: z.number().optional().nullable(),
  campaign_type: z.string(),
  name: z.string().min(1, 'Name is required').nonempty(),
  start_date: z.string().min(1, 'Start date is required').nonempty(),
  end_date: z.string().min(1, 'End date is required').nonempty(),
  deal_criteria: z.string().min(1, 'Deal criteria is required').nonempty(),
  min_order_value: z
    .string()
    .min(1, 'Minimum order value is required')
    .nonempty(),
  subsidy_type: z.string(),
  discount_type: z.string().min(1, 'Discount type is required').nonempty(),
  discount_value: z.string().min(1, 'Discount Value is required').nonempty(),
  apply_to: z.string().min(1, 'Applied to is required').nonempty(),
  is_active: z.boolean(),
  products: z
    .array(
      z.object({
        id: z.number(),
        title: z.string(),
      }),
    )
    .optional(),
  categories: z.array(z.string()).optional(),
});

export type PromotionForm = {
  id: number;
  campaign_type: string;
  name: string;
  start_date: string;
  end_date: string;
  deal_criteria: string;
  min_order_value: string;
  subsidy_type: string;
  discount_type: string;
  discount_value: string;
  apply_to: string;
  categories: {
    id: number;
    title: string;
  }[];
  agreement: string;
  is_active: boolean;
  products: {
    id: number;
    name: string;
  }[];
};

export type PromotionList = {
  id: number;
  campaign_type: string;
  name: string;
  start_date: string;
  end_date: string;
  apply_to: string;
  subsidy_type: string;
  deal_criteria: string;
  is_active: boolean;
};

export type PROGRAMS_FORM_TYPE = 'regular' | 'free_shipping';
