import { fetchRaw } from "@/common/utils/fetchClient";
import { OAuthStrategy, type OAuthUser } from "./oauth.strategy";

type GoogleTokenResponse = {
	access_token?: string;
};

type GoogleProfileResponse = {
	sub?: string;
	email?: string;
	name?: string;
	picture?: string;
};

const getErrorMessage = (error: unknown) =>
	error instanceof Error ? error.message : "Unknown Google OAuth error";

export class GoogleStrategy extends OAuthStrategy {
	name = "google";

	async verify(code: string): Promise<OAuthUser> {
		try {
			const tokenData = await fetchRaw<GoogleTokenResponse>(
				"https://oauth2.googleapis.com/token",
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						code,
						client_id: process.env.GOOGLE_CLIENT_ID,
						client_secret: process.env.GOOGLE_CLIENT_SECRET,
						redirect_uri: process.env.GOOGLE_REDIRECT_URI,
						grant_type: "authorization_code",
					}),
				},
			);

			if (!tokenData.access_token) {
				throw new Error("Failed to get Google access token");
			}

			const profile = await fetchRaw<GoogleProfileResponse>(
				"https://www.googleapis.com/oauth2/v3/userinfo",
				{
					headers: {
						Authorization: `Bearer ${tokenData.access_token}`,
					},
				},
			);

			if (!profile.sub || !profile.email) {
				throw new Error("Invalid Google profile");
			}

			return {
				id: profile.sub,
				email: profile.email,
				name: profile.name,
				avatar_url: profile.picture,
			};
		} catch (error: unknown) {
			throw new Error(`Google verification failed: ${getErrorMessage(error)}`);
		}
	}
}
