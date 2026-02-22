export interface OAuthUser {
  id: string;
  email: string;
  name?: string;
  avatar_url?: string;
}

export abstract class OAuthStrategy {
  abstract name: string;
  abstract verify(token: string): Promise<OAuthUser>;
}
