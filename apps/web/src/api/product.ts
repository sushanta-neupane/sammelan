import 'server-only';

import END_POINTS from '@/constants/endpoints';
import { getToken, myFetch } from '@/lib/api';
import type { CategoryOptions, ProductCategory } from '@/lib/types/product';
import { offsetCal } from '@/lib/utils';

export const getProductCategories = async ({
  search,
  limit,
  page,
}: {
  search?: string;
  limit?: string;
  page?: string;
} = {}) => {
  const token = await getToken();

  const searchParams = new URLSearchParams();

  if (search) {
    searchParams.set('search', search);
  }
  searchParams.set('limit', limit ?? '10');
  searchParams.set('offset', offsetCal(limit, page));

  return myFetch<ProductCategory[]>(
    `${END_POINTS.CATEGORY}/?${searchParams.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/JSON',
      },
    },
  );
};

export const getProductCategoryOptions = async (id: number) => {
  const token = await getToken();

  return await myFetch<CategoryOptions>(
    `${END_POINTS.CATEGORY}/${id}/get_options/`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/JSON',
      },
    },
  );
};
