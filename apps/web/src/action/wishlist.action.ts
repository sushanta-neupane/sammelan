"use server";

import { revalidatePath } from "next/cache";
import { getCookies, myFetch } from "@/lib/api";
import END_POINTS from "@/lib/constants/endpoints";
import type { PaginatedData, PaginationParams } from "@/lib/types/api.types";
import type { WishlistType } from "@/lib/types/event.types";

const withPagination = (url: string, pagination?: PaginationParams) => {
  const params = new URLSearchParams();

  if (pagination?.page) {
    params.set("page", String(pagination.page));
  }

  if (pagination?.limit) {
    params.set("limit", String(pagination.limit));
  }

  const query = params.toString();
  return query ? `${url}?${query}` : url;
};

export const addToWishlist = async (eventId: string) => {
  const cookies = await getCookies();
  const response = await myFetch<void>(`${END_POINTS.WISHLIST}/${eventId}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cookies}`,
    },
  });
  revalidatePath("/(dashboard)/wishlist");
  revalidatePath("/(dashboard)/events");
  revalidatePath("/");
  return response;
};

export const removeFromWishlist = async (eventId: string) => {
  const cookies = await getCookies();
  const response = await myFetch<void>(`${END_POINTS.WISHLIST}/${eventId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cookies}`,
    },
  });
  revalidatePath("/(dashboard)/wishlist");
  revalidatePath("/(dashboard)/events");
  revalidatePath("/");
  return response;
};

export const getWishlist = async (pagination?: PaginationParams) => {
  const cookies = await getCookies();
  const response = await myFetch<PaginatedData<WishlistType>>(
    withPagination(END_POINTS.WISHLIST, pagination),
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
    },
  );
  return response;
};
