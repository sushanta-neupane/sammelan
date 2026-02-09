import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
export function offsetCal(limit: string | undefined, page: string | undefined) {
  if (
    (limit === undefined && page === undefined) ||
    (limit !== undefined && page === undefined)
  ) {
    return '0';
  } else if (limit === undefined && page !== undefined) {
    return (Number(page) * 10 - 10).toString();
  } else {
    return (Number(page) * Number(limit) - Number(limit)).toString();
  }
}

export function generateSearchParams(
  currentSearchParams: URLSearchParamsIterator<[string, string]>,
  key: string,
  value: string,
): URLSearchParams {
  const newUrlSearchParams = new URLSearchParams(
    Array.from(currentSearchParams),
  );
  if (value === '' && newUrlSearchParams.get(key)) {
    newUrlSearchParams.delete(key);
  } else {
    newUrlSearchParams.set(key, value);
  }
  return newUrlSearchParams;
}

export function isEmptyObject<T extends object>(obj: T): boolean {
  return Object.keys(obj).length === 0;
}
