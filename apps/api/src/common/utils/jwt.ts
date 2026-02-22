// utils/jwt.ts
import jwt from "jsonwebtoken";
import { env } from './envConfig';
import { UserRole } from "@/common/constants/user";

const JWT_SECRET = env.JWT_SECRET ;
const JWT_EXPIRES_IN = "1d"; // or "7d", etc.

export const generateToken = (user: { id: number; email: string; role: UserRole }) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

export const verifyToken = (token: string) => {
  return jwt.verify(token, JWT_SECRET);
};
