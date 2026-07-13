export type SignInResponse = {
  accessToken?: string;
  refreshToken?: string;
  token?: string;
  requiresVerification?: boolean;
  email?: string;
} & UserType;

export type VerifyOtpResponse = {
  email: string;
};

export type UserType = {
  user: {
    id: number;
    publicId?: string;
    fullName?: string;
    phone?: string | null;
    email: string;
    password?: string;
    socialId?: string | null;
    provider?: string;
    hasPassword?: boolean;
    role: string;
    name?: string | null;
    fullNameDisplay?: string | null;
    avatarUrl: string | null;
    createdAt: string;
    updatedAt: string;
    lastLogin?: string;
    lastLoginAt?: string | null;
    emailVerifiedAt?: string | null;
    status?: string;
    isVerified?: false;
    isActive?: true;
  };
};
