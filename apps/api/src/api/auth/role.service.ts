import { countLiveEventsByOrganizer } from "../event/event.model";
import { findUserById, updateUser } from "./auth.model";

/**
 * Keeps a user's role in sync with their event activity.
 *
 *  - A `user` who creates an event becomes an `organizer` (promoteToOrganizer).
 *  - An `organizer` with no remaining live events (after completing,
 *    cancelling or deleting one) is demoted back to `user`.
 *  - `admin` is never modified here.
 *
 * These run as best-effort side effects: a failure to reconcile the role must
 * never fail the underlying event operation, so everything is wrapped in
 * try/catch and only logged.
 */

const getRole = async (userId: number) => {
	const user = await findUserById(userId);
	return user?.role ?? null;
};

/** Promote a plain `user` to `organizer`. No-op for `organizer`/`admin`. */
export const promoteToOrganizer = async (userId: number) => {
	try {
		const role = await getRole(userId);
		if (role === "user") {
			await updateUser(userId, { role: "organizer" });
		}
	} catch (err) {
		console.error("promoteToOrganizer failed", { userId, err });
	}
};

/**
 * Reconcile a user's role against their current live-event count:
 *  - `user` with at least one live event  -> `organizer`
 *  - `organizer` with no live events left -> `user`
 * `admin` and other roles are left untouched.
 */
export const reconcileOrganizerRole = async (userId: number) => {
	try {
		const role = await getRole(userId);
		if (role !== "user" && role !== "organizer") return;

		const liveEvents = await countLiveEventsByOrganizer(userId);

		if (liveEvents > 0 && role === "user") {
			await updateUser(userId, { role: "organizer" });
		} else if (liveEvents === 0 && role === "organizer") {
			await updateUser(userId, { role: "user" });
		}
	} catch (err) {
		console.error("reconcileOrganizerRole failed", { userId, err });
	}
};
