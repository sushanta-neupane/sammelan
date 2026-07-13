"use server";
import { revalidatePath } from "next/cache";
import { getCookies, myFetch, saveAuthCookies } from "@/lib/api";
import END_POINTS from "@/lib/constants/endpoints";
import type { UserType } from "@/lib/types/auth.types";

export const getUserProfile = async () => {
  const cookies = await getCookies();
  const response = await myFetch<UserType>(END_POINTS.GET_USER_PROFILE, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cookies}`,
    },
  });

  return response;
};

/**
 * Re-reads the user from the API and rewrites the `user` cookie so role
 * changes (e.g. user -> organizer after creating an event, or organizer ->
 * user once their last live event ends) take effect without re-login. Returns
 * the freshest role, or null if it couldn't be refreshed.
 */
export const syncSessionRole = async () => {
  const response = await getUserProfile();
  const user = response.success ? response.data?.user : null;

  if (user) {
    await saveAuthCookies({ user });
    return user.role ?? null;
  }

  return null;
};

export const changePasswordAction = async (
  oldPassword: string | undefined,
  newPassword: string,
) => {
  const token = await getCookies();
  const body = oldPassword ? { oldPassword, newPassword } : { newPassword };

  return myFetch<null>(END_POINTS.CHANGE_PASSWORD, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
};

export type UpdateProfileRequest = {
  name?: string;
  avatar_url?: string;
};

export const updateProfileAction = async (
  payload: UpdateProfileRequest | FormData,
) => {
  const token = await getCookies();

  const body =
    payload instanceof FormData
      ? payload
      : (() => {
          const formData = new FormData();
          if (payload.name) formData.append("name", payload.name);
          if (payload.avatar_url)
            formData.append("avatar_url", payload.avatar_url);
          return formData;
        })();

  const response = await myFetch<UserType>(END_POINTS.GET_USER_PROFILE, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body,
  });

  if (response.success) {
    if (response.data?.user) {
      await saveAuthCookies({ user: response.data.user });
    }
    revalidatePath("/profile");
    revalidatePath("/profile/account");
    revalidatePath("/profile/my-events");
    revalidatePath("/profile/my-wishlist");
  }

  return response;
};
