import type { Image } from './user';

export type OrderItem = {
  id: number;
  order_number: string;
  user_email: string;
  order_items: {
    id: number;
    product_variant: {
      product_name: string;
      variant_options: {
        option: {
          id: number;
          title: string;
          color_code?: string;
        };
      };
      media: string;
    };
    quantity: number;
    unit_price: number;
    item_status: string;
    remarks: string;
    related_images?: Image[];
    measurements?: {
      measurement: string;
      value: string;
      unit: string;
    }[];
    estimated_delivery_date?: string;
  }[];
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  create_shipping: boolean;
};

export type VendorOrderStats = {
  pending: number;
  vendor_accepted: number;
  vendor_rejected: number;
  shipped: number;
  returned: number;
  delivered: number;
  cancelled: number;
  total: number;
};
