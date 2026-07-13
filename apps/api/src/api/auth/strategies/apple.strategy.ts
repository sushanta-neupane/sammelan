import { OAuthStrategy, type OAuthUser } from "./oauth.strategy";

// import appleSignin from "apple-signin-auth"; // If they want to use this later

const getErrorMessage = (error: unknown) =>
	error instanceof Error ? error.message : "Unknown Apple OAuth error";

export class AppleStrategy extends OAuthStrategy {
	name = "apple";

	async verify(token: string): Promise<OAuthUser> {
		try {
			// Apple verification typically involves verifying a JWT (identityToken)
			// This requires the Apple Public Key and matching the audience (Client ID)

			// For now, we provide the structure. In a real app, you'd use a library
			// like `apple-signin-auth` or `passport-apple`.

			// Mocking verification for now as it requires specific env vars
			// In production, you would decode and verify the token here.

			// Example of what it might look like:
			// const { sub: id, email } = await appleSignin.verifyIdToken(token, {
			//   audience: env.APPLE_CLIENT_ID,
			//   ignoreExpiration: false,
			// });

			// For demonstration, we'll assume the token is the user ID if not configured
			// but the goal is to show the pattern.

			return {
				id: token, // This should be the 'sub' from the verified token
				email: "", // This should be from the token
			};
		} catch (error: unknown) {
			throw new Error(`Apple verification failed: ${getErrorMessage(error)}`);
		}
	}
}
