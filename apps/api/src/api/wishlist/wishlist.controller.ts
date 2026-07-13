import type { Request, Response } from "express";
import { DEFAULT_LIMIT, DEFAULT_PAGE } from "@/common/models/pagination";
import {
	addToWishlistService,
	getUserWishlistService,
	removeFromWishlistService,
} from "./wishlist.service";

class WishlistController {
	public addToWishlist = async (req: Request, res: Response) => {
		const user = req.decoded_user!;
		const { eventId } = req.params;
		const serviceResponse = await addToWishlistService(
			user.id,
			eventId as string,
		);
		return res.status(serviceResponse.statusCode).send(serviceResponse);
	};

	public getUserWishlist = async (req: Request, res: Response) => {
		const user = req.decoded_user!;
		const page = Number(req.query.page ?? DEFAULT_PAGE);
		const limit = Number(req.query.limit ?? DEFAULT_LIMIT);
		const serviceResponse = await getUserWishlistService(user.id, {
			page,
			limit,
		});
		return res.status(serviceResponse.statusCode).send(serviceResponse);
	};

	public removeFromWishlist = async (req: Request, res: Response) => {
		const user = req.decoded_user!;
		const { eventId } = req.params;
		const serviceResponse = await removeFromWishlistService(
			user.id,
			eventId as string,
		);
		return res.status(serviceResponse.statusCode).send(serviceResponse);
	};
}

export const wishlistController = new WishlistController();
