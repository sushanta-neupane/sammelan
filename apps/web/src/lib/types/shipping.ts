export type OrderInfo = {
  id: number;
  order_number: string;
  total_price: number;
  status: string;
  created_at: string;
};

type VariantOption = {
  id: number;
  title: string;
  color_code?: string | null;
};
type ProductVariant = {
  product_name: string;
  variant_options: {
    [option: string]: VariantOption;
  };
  media: string;
};

type Item = {
  id: number;
  product_variant: ProductVariant;
  quantity: number;
  unit_price: string;
  item_status: string;
  total_price: string;
  remarks: string;
  weight: string;
};

type Customer = {
  name: string;
  email: string;
  address: string;
  phone_number: string;
};
export type TrackOrderData = {
  vendor_name: string;
  vendor_slug: string;
  pickup_address: string;
  tracking_number: string;
  customer: Customer;
  items: Item[];
};

export type TrackOrder = {
  orderid: number;
  status:
    | 'Pickup Order Created'
    | 'Sent for Pickup'
    | 'Pickup Complete'
    | 'Sent for Delivery'
    | 'Delivered';
  added_time: string;
  vendor_return: string;
}[];

export type CommentsType = {
  pk: number;
  orderid: number;
  comments: string;
  addedBy: string;
  added_time: string;
}[];
