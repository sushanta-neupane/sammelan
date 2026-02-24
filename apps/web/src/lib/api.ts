import { cookies } from 'next/headers';
import 'server-only';

export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T | null;
  statusCode: number;
};

export const myFetch = async <T>(
  url: string,
  options?: RequestInit,
): Promise<ApiResponse<T>> => {
  try {
    const response = await fetch(url, options);

    // Handle empty responses (e.g. DELETE)
    if (response.status === 204) {
      return {
        success: true,
        message: 'No content',
        data: null,
        statusCode: 204,
      };
    }

    const json = (await response.json()) as ApiResponse<T>;

    return {
      success: json.success,
      message: json.message,
      data: json.data ?? null,
      statusCode: response.status,
    };
  } catch (error) {
    console.error('Fetch failed:', error);

    return {
      success: false,
      message: 'Something went wrong',
      data: null,
      statusCode: 500,
    };
  }
};


export const getCookies = async () => {
  const c = await cookies();
  const token = c.get('token')?.value || '';
  return token;
}