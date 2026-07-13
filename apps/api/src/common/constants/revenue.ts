export const PLATFORM_COMMISSION_RATE = 0.1;

export const calculatePlatformCommission = (amount: number) =>
	Math.round(amount * PLATFORM_COMMISSION_RATE);

export const calculateNetRevenue = (amount: number) =>
	amount - calculatePlatformCommission(amount);
