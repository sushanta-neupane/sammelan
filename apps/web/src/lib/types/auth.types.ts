export type SignInResponse ={
   
    token : string
} & UserType
    
export type UserType = {user : {
    id: number,
    email: string,
    password: string,
    socialId: string | null,
    provider: string,
    role: string,
    name: string | null,
    avatarUrl: string | null,
    createdAt: string,
    updatedAt: string,
    lastLogin: string,
    isVerified: false,
    isActive: true
  }}