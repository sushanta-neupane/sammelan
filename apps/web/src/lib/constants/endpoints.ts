import { env } from '@/env';


const api = env.API_URL 
export const END_POINTS = {
  SIGN_IN: `${env.API_URL}/auth/login`,
  SIGN_UP: `${env.API_URL}/auth/register`,
  GET_USER_PROFILE: `${env.API_URL}/auth/profile`,

  // Add other endpoints as needed
};

export default END_POINTS;
