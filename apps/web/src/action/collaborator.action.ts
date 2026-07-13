"use server";

import { revalidatePath } from "next/cache";
import { getCookies, myFetch } from "@/lib/api";
import END_POINTS from "@/lib/constants/endpoints";
import type {
  AddCollaboratorRequest,
  CollaboratorType,
  UpdateCollaboratorRequest,
} from "@/lib/types/collaborator.types";

export const getCollaborators = async (eventId: string) => {
  const cookies = await getCookies();
  const response = await myFetch<CollaboratorType[]>(
    `${END_POINTS.COLLABORATOR}/${eventId}`,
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

export const addCollaborator = async (
  eventId: string,
  data: AddCollaboratorRequest,
) => {
  const cookies = await getCookies();
  const response = await myFetch<void>(
    `${END_POINTS.COLLABORATOR}/${eventId}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
      body: JSON.stringify(data),
    },
  );
  console.log("addCollaborator response:", response);
  revalidatePath(`/(dashboard)/events/${eventId}/collaborator`);
  return response;
};

export const updateCollaborator = async (
  eventId: string,
  userId: string,
  data: UpdateCollaboratorRequest,
) => {
  const cookies = await getCookies();
  const response = await myFetch<void>(
    `${END_POINTS.COLLABORATOR}/${eventId}/${userId}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
      body: JSON.stringify(data),
    },
  );
  console.log("updateCollaborator response:", response);
  revalidatePath(`/(dashboard)/events/${eventId}/collaborator`);
  return response;
};

export const deleteCollaborator = async (eventId: string, userId: string) => {
  const cookies = await getCookies();
  const response = await myFetch<void>(
    `${END_POINTS.COLLABORATOR}/${eventId}/${userId}`,
    {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
    },
  );
  console.log("deleteCollaborator response:", response);
  revalidatePath(`/(dashboard)/events/${eventId}/collaborator`);
  return response;
};
