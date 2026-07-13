export type PaginationParams = {
  page?: number;
  limit?: number;
  q?: string;
  tag?: string;
};

export type PaginatedData<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
};
