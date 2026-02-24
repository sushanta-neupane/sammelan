"use server";
import { getCookies, myFetch } from '@/lib/api';
import END_POINTS from '@/lib/constants/endpoints';
import { UserType } from '@/lib/types/auth.types';

export const getUserProfile = async () => {
    const cookies = await getCookies();
  const response = await myFetch<UserType>(END_POINTS.GET_USER_PROFILE, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cookies}`,
    },
  });


return response

};
