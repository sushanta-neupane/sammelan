import bcrypt from "bcrypt";
import { insertUser, findUserByEmail, findUserBySocialId, updateLastLogin, createOAuthUser, updateUser } from "./auth.model";
import { ServiceResponse } from "@/common/models/serviceResponse";
import { StatusCodes } from "http-status-codes";
import { oauthManager } from "./strategies/strategy.manager";
import { generateToken } from '@/common/utils/jwt';
import { AUTH_PROVIDERS, OAuthProvider } from "@/common/constants/user";


export const registerUserService =   async (data: { email: string; password: string; name?: string }) => {
  try {
    const existing = await findUserByEmail(data.email);
    if (existing) {
      return ServiceResponse().failure("User already exists", null, StatusCodes.CONFLICT);
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);
    const user = await insertUser({ ...data, password: hashedPassword, provider: "email" });
    await updateLastLogin(user[0].id);
    const token = generateToken(user[0]);

    return ServiceResponse().success("User registered successfully",{ user: user[0], token }, StatusCodes.CREATED);
  } catch (err: any) {
    return ServiceResponse().failure(err.message, null, StatusCodes.INTERNAL_SERVER_ERROR);
  }
};

export const loginUserService = async (email: string, password: string) => {
  try {
    const user = await findUserByEmail(email);
    if (!user) {
      return ServiceResponse().failure("Invalid Credentials", null, StatusCodes.NOT_FOUND);
    }

    const isValid = await bcrypt.compare(password, user.password!);
    if (!isValid) {
      return ServiceResponse().failure("Invalid Credentials", null, StatusCodes.UNAUTHORIZED);
    }

    await updateLastLogin(user.id);
    const token = generateToken(user);
    return ServiceResponse().success("Login successful", { user, token }, StatusCodes.OK);
  } catch (err: any) {
    return ServiceResponse().failure(err.message, null, StatusCodes.INTERNAL_SERVER_ERROR);
  }
};

export const oauthCallbackService = async (
  provider: OAuthProvider,
  code: string
) => {
  try {
   
      const strategy = oauthManager.getStrategy(provider);
      const { email, name, id ,avatar_url } = await strategy.verify(code);
      const existingUser = await findUserBySocialId(provider,id);
  
      if (existingUser) {
        if(existingUser.provider === AUTH_PROVIDERS[0]){
          return ServiceResponse().failure("User already exists with different provider", null, StatusCodes.CONFLICT);
        }
        await updateLastLogin(existingUser.id);
        const token = generateToken(existingUser);
        return ServiceResponse().success("OAuth login successful", { user: existingUser, token }, StatusCodes.OK);
      }

      const newUser = await createOAuthUser({
        email,
        name,
        avatar_url,
        provider,
        providerId: id,
      });
      const token = generateToken({id : newUser[0].id, email: newUser[0].email , role: newUser[0].role});
      return ServiceResponse().success("OAuth login successful", { user: newUser, token }, StatusCodes.OK);
  } catch (err: any) {
    return ServiceResponse().failure(
      err.message,
      null,
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};




export const profileService = async (
  email: string,
) => {
  try {
    const user = await findUserByEmail(email);

    if (user) {
      const { password, ...existingUser } = user;
      await updateLastLogin(existingUser.id);
      return ServiceResponse().success("Profile fetched successfully", { user: existingUser }, StatusCodes.OK);
    }
    return ServiceResponse().failure("User not found", null, StatusCodes.NOT_FOUND);

  } catch (err: any) {
    return ServiceResponse().failure(
      err.message,
      null,
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const updateProfileService = async (email: string, data: { name?: string; avatar_url?: string }) => {
  try {
    const user = await findUserByEmail(email);
    if (!user) {
      return ServiceResponse().failure("User not found", null, StatusCodes.NOT_FOUND);
    }

    const updatedUser = await updateUser(user.id, data);
    const { password, ...userWithoutPassword } = updatedUser[0];

    return ServiceResponse().success("Profile updated successfully", { user: userWithoutPassword }, StatusCodes.OK);
  } catch (err: any) {
    return ServiceResponse().failure(err.message, null, StatusCodes.INTERNAL_SERVER_ERROR);
  }
};

export const changePasswordService = async (email: string, data: { oldPassword: string; newPassword: string }) => {
  try {
    const user = await findUserByEmail(email);
    if (!user) {
      return ServiceResponse().failure("User not found", null, StatusCodes.NOT_FOUND);
    }

    if (!user.password) {
      return ServiceResponse().failure("Social login users cannot change password", null, StatusCodes.BAD_REQUEST);
    }

    const isValid = await bcrypt.compare(data.oldPassword, user.password);
    if (!isValid) {
      return ServiceResponse().failure("Invalid old password", null, StatusCodes.UNAUTHORIZED);
    }

    const hashedPassword = await bcrypt.hash(data.newPassword, 10);
    await updateUser(user.id, { password: hashedPassword });

    return ServiceResponse().success("Password changed successfully", null, StatusCodes.OK);
  } catch (err: any) {
    return ServiceResponse().failure(err.message, null, StatusCodes.INTERNAL_SERVER_ERROR);
  }
};



