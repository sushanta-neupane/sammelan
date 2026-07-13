export const USER_PLANS = ["free", "premium"] as const;
export type UserPlan = (typeof USER_PLANS)[number];

export type PlanLimits = {
	maxEvents: number;
	maxAttendeesPerEvent: number;
};

export const PLAN_LIMITS: Record<UserPlan, PlanLimits> = {
	free: {
		maxEvents: 2,
		maxAttendeesPerEvent: 50,
	},
	premium: {
		maxEvents: Number.POSITIVE_INFINITY,
		maxAttendeesPerEvent: Number.POSITIVE_INFINITY,
	},
};

export const PREMIUM_PRICE_NPR = 500;
export const PREMIUM_DURATION_DAYS = 365;

export const resolveActivePlan = (
	plan: UserPlan,
	planExpiresAt: Date | null,
): UserPlan => {
	if (plan === "premium") {
		if (!planExpiresAt || planExpiresAt > new Date()) {
			return "premium";
		}
		return "free";
	}
	return "free";
};
