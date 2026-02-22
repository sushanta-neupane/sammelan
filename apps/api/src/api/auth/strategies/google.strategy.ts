import { OAuthStrategy, type OAuthUser } from "./oauth.strategy";
import { fetchRaw } from "@/common/utils/fetchClient";

export class GoogleStrategy extends OAuthStrategy {
  name = "google";

  async verify(code: string): Promise<OAuthUser> {
    try {

      const tokenData = await fetchRaw<any>(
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
        }
      );

      if (!tokenData.access_token) {
        throw new Error("Failed to get Google access token");
      }


      const profile = await fetchRaw<any>(
        "https://www.googleapis.com/oauth2/v3/userinfo",
        {
          headers: {
            Authorization: `Bearer ${tokenData.access_token}`,
          },
        }
      );

      if (!profile.sub) {
        throw new Error("Invalid Google profile");
      }

      return {
        id: profile.sub,
        email: profile.email,
        name: profile.name,
        avatar_url: profile.picture,
      };
    } catch (error: any) {
      throw new Error(`Google verification failed: ${error.message}`);
    }
  }
}
