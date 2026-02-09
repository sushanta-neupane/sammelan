import 'server-only';
import END_POINTS from '@/constants/endpoints';
import { getToken, myFetch } from '@/lib/api';
import type { User } from '@/lib/types/user';
import type { MultiOptions, Vendor } from '@/lib/types/vendor';

export const getUser = async (token: string | undefined) => {
  return await myFetch<User>(`${END_POINTS.USER}/`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    next: {
      tags: ['getUser'],
    },
  });
};

export const getVendor = async (token: string | undefined) => {
  return await myFetch<Vendor>(`${END_POINTS.VENDOR}/`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    next: {
      tags: ['getVendor'],
    },
  });
};

export const getMultiOption = async () => {
  const token = await getToken();

  return await myFetch<MultiOptions>(`${END_POINTS.MULTIOPTION}/`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};
