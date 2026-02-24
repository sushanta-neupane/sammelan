"use server";

import { myFetch } from '@/lib/api';
import END_POINTS from '@/lib/constants/endpoints';
import { SignInResponse } from '@/lib/types/auth.types';
import { cookies } from 'next/headers';




export const signIn = async (email: string, password: string) => {
  console.log(email, password);

 const response = await myFetch<SignInResponse>(END_POINTS.SIGN_IN, {method : 'POST', body: JSON.stringify({email, password}), headers: {'Content-Type': 'application/json'}});

    if(response.success){
        const c = await cookies();
        c.set('token',response.data?.token || '', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
        
        });
    }

  console.log(response.data)
  return response;
};
