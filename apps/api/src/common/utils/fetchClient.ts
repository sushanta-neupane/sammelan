export type ApiResponse<T> =
	| {
			status: true;
			message: string;
			data: T;
			errors: { [key: string]: string | string[] } | null;
	  }
	| {
			status: false;
			message: string;
			data: Record<PropertyKey, never>;
			errors: { [key: string]: string | string[] } | null;
	  };

export const fetchApi = async <T>(
	url: string,
	options: RequestInit = {},
): Promise<ApiResponse<T>> => {
	const res = await fetch(url, options);
	if (!res.ok) throw new Error(await res.text());
	return res.json() as Promise<ApiResponse<T>>;
};

export const fetchRaw = async <T>(
	url: string,
	options: RequestInit = {},
): Promise<T> => {
	const res = await fetch(url, options);
	if (!res.ok) throw new Error(await res.text());
	return res.json() as Promise<T>;
};
