export type AnalyticsSummary = {
  total_orders: {
    today: number;
    yesterday: number;
    last_week: number;
    percentage_change: number;
  };
  recent_orders: {
    id: number;
    orderid: string;
    product: string;
    amount: number;
    expected_delivery: string;
    status: string;
  }[];
  total_earnings: {
    today_earnings: number;
    yesterday_earnings: number;
    percentage_change: number;
    last_week_earnings: number;
  };
  top_selling_products: {
    product_name: string;
    total_orders: number;
    total_amount: number;
  }[];
  products: {
    verified_products: number;
    unverified_products: number;
    percentage_change: number;
    this_month_products: number;
    last_month_products: number;
  };
  active_customers: {
    last_month_customers: number;
    last_week_customers: number;
    this_week_customers: number;
    percentage_change: number;
  };
  unresolved: {
    total: number;
    pending: number;
    returned: number;
  };
};

export type TopSellingCategoriesType = {
  category_name: string;
  total_quantity: number;
  percentage: 100;
}[];

export type OrderOverviewType = {
  date: string;
  order_count: number;
}[];

export type RevenueGrowth = {
  month: string;
  total_earnings: number;
}[];
