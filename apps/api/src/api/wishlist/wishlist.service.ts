import { StatusCodes } from "http-status-codes";
import type { PaginationQuery } from "@/common/models/pagination";
import { ServiceResponse } from "@/common/models/serviceResponse";
import { findEventById } from "../event/event.model";
import {
	addToWishlist,
	findUserWishlist,
	removeFromWishlist,
} from "./wishlist.model";

/* ======================================================
   ADD TO WISHLIST
====================================================== */

export const addToWishlistService = async (userId: number, eventId: string) => {
	try {
		const event = await findEventById(eventId);
		if (!event) {
			return ServiceResponse().failure(
				"Event not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const wishlist = await addToWishlist(userId, eventId);

		return ServiceResponse().success(
			"Event added to wishlist successfully",
			wishlist,
			StatusCodes.CREATED,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

/* ======================================================
   GET USER WISHLIST
====================================================== */

export const getUserWishlistService = async (
	userId: number,
	pagination: PaginationQuery,
) => {
	try {
		const wishlist = await findUserWishlist(userId, pagination);

		return ServiceResponse().success(
			"Wishlist fetched successfully",
			wishlist,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

/* ======================================================
   REMOVE FROM WISHLIST
====================================================== */

export const removeFromWishlistService = async (
	userId: number,
	eventId: string,
) => {
	try {
		const result = await removeFromWishlist(userId, eventId);

		if (result.length === 0) {
			return ServiceResponse().failure(
				"Event not found in wishlist",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		return ServiceResponse().success(
			"Event removed from wishlist successfully",
			null,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};
