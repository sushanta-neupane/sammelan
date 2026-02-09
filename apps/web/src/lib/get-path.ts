import 'server-only';
import { headers } from 'next/headers';

export async function getCurrentPath() {
  try {
    const headersList = await headers();
    const pathname = headersList.get('x-pathname');
    const search = headersList.get('x-search');

    if (pathname) {
      return pathname + (search ? search : '');
    }

    const referer = headersList.get('referer');
    if (referer) {
      const url = new URL(referer);
      return url.pathname + url.search;
    }

    return '/';
  } catch (error) {
    console.log('Error getting current path:', error);
    return '/';
  }
}
