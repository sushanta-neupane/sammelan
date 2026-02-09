import 'server-only';
import END_POINTS from '@/constants/endpoints';
import { getToken, myFetch, type WithPagination } from '@/lib/api';
import type { FileManagerType } from '@/lib/types/file-manager';
import { offsetCal } from '@/lib/utils';

export const getFolder = async ({
  limit,
  page,
  search,
  sort,
  owner,
  parent,
}: {
  limit?: string;
  page?: string;
  search?: string;
  sort?: string;
  owner?: string;
  parent?: string;
} = {}) => {
  const token = await getToken();

  const searchParams = new URLSearchParams();
  searchParams.set('limit', limit ?? '20');
  searchParams.set('offset', offsetCal(limit ?? '20', page));

  if (search) {
    searchParams.set('search', search);
  }

  if (sort) {
    searchParams.set('ordering', sort);
  }

  if (owner) {
    searchParams.set('ownership', owner);
  }

  if (parent) {
    searchParams.set('parent', parent);
  }

  return await myFetch<WithPagination<FileManagerType>>(
    `${END_POINTS.FOLDER}/?${searchParams.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );
};
