import { z } from 'zod';
import type { Image } from './user';

export type SelectedProductVariant = {
  variantId: number;
  optionsId: number[];
}[];

export type DefaultSelectedProductVariant = {
  variant: { id: number; name: string };
  options: { id: number; name: string }[];
}[];

export type Product = {
  id: number;
  name: string;
  name_in_english?: string | null;
  category: {
    id: number;
    title: string;
  };
  price: number;
  special_price: number | null;
  stock: number;
  sold: number;
  variant_count: number;
  is_active: boolean;
  is_verified: boolean;
  product_medias: {
    id: number;
    images: Image[];
    video_url: string | null;
  } | null;
};

export type ProductDetail = Product & {
  description: string;
  highlights: string;
  good_type: z.infer<typeof productFormSchema>['good_type'];
  warranty_type: z.infer<typeof productFormSchema>['warranty_type'];
  warranty_period: string;
  warranty_policy: string | null;
  product_specifications: {
    id: number;
    specification: { id: number; name: string };
    value: string;
  }[];
};

export type ProductVariant = {
  id: number;
  pv_type: z.infer<typeof productFormSchema>['variant'][0]['pv_type'];
  product: string;
  sku: string;
  price: string;
  special_price: string | null;
  stock: number;
  sold: number;
  package_weight: string;
  package_length: string;
  package_breadth: string;
  package_height: string;
  variant_options: {
    id: number;
    variant_type: {
      id: number;
      title: string;
    };
    title: string;
    color_code: string | null;
  }[];
  availability: boolean;
  variant_medias: {
    id: number;
    images: Image[];
    video_url: string | null;
  } | null;
};

export type ProductStats = {
  total_products: number;
  active_products: number;
  inactive_products: number;
  drafts: number;
  verified_products: number;
  pending_products: number;
  rejected_products: number;
};

export type MyProductCategory = {
  id: number;
  title: string;
};

export type ProductCategory = {
  id: number;
  title: string;
  slug: string;
  path: string;
  sub_categories: ProductCategory[];
};

export type CategoryOptions = {
  variant_type: {
    id: number;
    title: string;
    variant_options: {
      id: number;
      title: string;
    }[];
  }[];
  specification: { id: number; title: string; values: string[] }[];
};

export const productFormSchema = z
  .object({
    id: z.number(),
    name: z
      .string()
      .min(5, { message: 'Product name must be atleast 5 character.' }),
    name_in_english: z
      .string()
      .min(5, {
        message: 'Product name in english must be atleast 5 character.',
      })
      .or(z.literal('')),
    category: z.number().gt(0, { message: 'Category must be selected' }),
    description: z
      .string()
      .min(5, { message: 'Description must be atleast 5 character.' }),
    highlights: z
      .string()
      .min(5, { message: 'Highlight must be atleast 5 character.' }),
    remarks: z.string().optional(),
    is_verified: z.boolean().optional(),
    image: z
      .array(
        z.object({
          id: z.number(),
          file: z.string().url(),
          file_name: z.string(),
          file_size: z.string(),
        }),
      )
      .min(1, { message: 'Product media is required' }),
    video_url: z
      .string()
      .url({ message: 'A valid url is required.' })
      .or(z.literal('')),
    variant: z.array(
      z.discriminatedUnion('pv_type', [
        z.object({
          pv_type: z.literal('parent'),
          product: z.number(),
          price: z
            .number({ required_error: 'Price is required' })
            .gt(0, { message: 'Price must be greater than 0' }),
          special_price: z.number(),
          sku: z
            .string()
            .min(10, { message: 'SKU must be atleast 10 character' })
            .max(50, { message: 'SKU must be atmost 50 character' }),
          stock: z
            .number({ required_error: 'Stock is required' })
            .gt(0, { message: 'Stock must be greater than 0' }),
          availability: z.boolean(),
          package_weight: z.number().optional(),
          package_length: z.number().optional(),
          package_breadth: z.number().optional(),
          package_height: z.number().optional(),
        }),
        z.object({
          pv_type: z.literal('child'),
          product: z.number(),
          sku: z
            .string()
            .min(10, { message: 'SKU must be atleast 10 character' })
            .max(50, { message: 'SKU must be atmost 50 character' }),
          price: z
            .number({ required_error: 'Price is required' })
            .gt(0, { message: 'Price must be greater than 0' }),
          special_price: z.number(),
          stock: z
            .number({ required_error: 'Stock is required' })
            .gt(0, { message: 'Stock must be greater than 0' }),
          package_weight: z.number().optional(),
          package_length: z.number().optional(),
          package_breadth: z.number().optional(),
          package_height: z.number().optional(),
          variant_options: z.array(z.number()),
          availability: z.boolean(),
          variant_medias: z.object({
            images: z.array(
              z.object({
                id: z.number(),
                file: z.string().url(),
                file_name: z.string(),
                file_size: z.string(),
              }),
            ),
            video_url: z.string(),
          }),
        }),
      ]),
    ),
    specification: z.array(
      z.object({
        id: z.number(),
        value: z.string({
          required_error: 'At least one item must be selected',
        }),
      }),
    ),
    good_type: z.union([z.literal('none'), z.literal('danger')]),
    warranty_type: z.union([
      z.literal('no_warranty'),
      z.literal('seller'),
      z.literal('brand'),
    ]),
    warranty_period: z.number().optional(),
    warranty_policy: z.string().optional(),
    is_active: z.boolean(),
    seperate_dimensions: z.boolean(),
    package_weight: z.number().optional(),
    package_length: z.number().optional(),
    package_breadth: z.number().optional(),
    package_height: z.number().optional(),
  })
  .superRefine((data, ctx) => {
    data.variant.forEach((d, i) => {
      if (d.price <= d.special_price) {
        ctx.addIssue({
          code: z.ZodIssueCode.too_small,
          minimum: 0,
          type: 'number',
          inclusive: false,
          path: ['variant', i, 'special_price'],
          message: 'Discount price must be smaller than price',
        });
      }
    });

    if (!data.seperate_dimensions) {
      if (!data.package_weight || data.package_weight <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.too_small,
          minimum: 0,
          type: 'number',
          inclusive: false,
          path: ['package_weight'],
          message: 'Weight must be greater than 0',
        });
      }

      if (!data.package_length || data.package_length <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.too_small,
          minimum: 0,
          type: 'number',
          inclusive: false,
          path: ['package_length'],
          message: 'Length must be greater than 0',
        });
      }

      if (!data.package_breadth || data.package_breadth <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.too_small,
          minimum: 0,
          type: 'number',
          inclusive: false,
          path: ['package_breadth'],
          message: 'Breadth must be greater than 0',
        });
      }

      if (!data.package_height || data.package_height <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.too_small,
          minimum: 0,
          type: 'number',
          inclusive: false,
          path: ['package_height'],
          message: 'Height must be greater than 0',
        });
      }
    }

    if (data.seperate_dimensions) {
      data.variant.forEach((variant, variantIndex) => {
        if (variant.pv_type === 'child') {
          if (!variant.package_weight || variant.package_weight <= 0) {
            ctx.addIssue({
              code: z.ZodIssueCode.too_small,
              minimum: 0,
              type: 'number',
              inclusive: false,
              path: ['variant', variantIndex, 'package_weight'],
              message: 'Variant weight must be greater than 0',
            });
          }

          if (!variant.package_length || variant.package_length <= 0) {
            ctx.addIssue({
              code: z.ZodIssueCode.too_small,
              minimum: 0,
              type: 'number',
              inclusive: false,
              path: ['variant', variantIndex, 'package_length'],
              message: 'Variant length must be greater than 0',
            });
          }

          if (!variant.package_breadth || variant.package_breadth <= 0) {
            ctx.addIssue({
              code: z.ZodIssueCode.too_small,
              minimum: 0,
              type: 'number',
              inclusive: false,
              path: ['variant', variantIndex, 'package_breadth'],
              message: 'Variant breadth must be greater than 0',
            });
          }

          if (!variant.package_height || variant.package_height <= 0) {
            ctx.addIssue({
              code: z.ZodIssueCode.too_small,
              minimum: 0,
              type: 'number',
              inclusive: false,
              path: ['variant', variantIndex, 'package_height'],
              message: 'Variant height must be greater than 0',
            });
          }
        }
      });
    }

    if (data.warranty_type !== 'no_warranty') {
      if (typeof data.warranty_period === 'undefined') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['warranty_period'],
          message: 'Warranty period is required',
        });
      } else if (data.warranty_period <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.too_small,
          minimum: 0,
          type: 'number',
          inclusive: false,
          path: ['warranty_period'],
          message: 'Warranty period must be greater than 0',
        });
      }

      if (!data.warranty_policy) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['warranty_policy'],
          message: 'Warranty policy is required',
        });
      } else if (data.warranty_policy.length < 10) {
        ctx.addIssue({
          code: z.ZodIssueCode.too_small,
          minimum: 10,
          type: 'string',
          inclusive: true,
          path: ['warranty_policy'],
          message: 'Warranty policy must be at least 10 characters',
        });
      }
    }
  });

export type ProductDraft = {
  id: number;
  data: {
    product: {
      name: string;
      name_in_english: string;
      category: number;
      description: string;
      highlights: string;
      good_type: z.infer<typeof productFormSchema>['good_type'];
      warranty_type: z.infer<typeof productFormSchema>['warranty_type'];
      warranty_period: number | undefined;
      warranty_policy: string | undefined;
      is_active: boolean;
      seperate_dimensions: boolean;
      package_weight: number | undefined;
      package_length: number | undefined;
      package_breadth: number | undefined;
      package_height: number | undefined;
    };
    product_variant: z.infer<typeof productFormSchema>['variant'];
    product_media: {
      image: z.infer<typeof productFormSchema>['image'];
      video_url: z.infer<typeof productFormSchema>['video_url'];
    };
    product_specification: z.infer<typeof productFormSchema>['specification'];
  };
  updated_at: '2025-04-29T16:14:27.952954+05:45';
};

export type ProductsLoading = {
  id: number;
  name: string;
};
