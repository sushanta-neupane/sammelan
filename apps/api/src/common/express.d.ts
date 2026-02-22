// src/types/express.d.ts
import "express";

import { UserRole } from "./constants/user";

export interface AuthTokenPayload {
  id: number;
  email: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      decoded_user?: AuthTokenPayload;
    }
  }
}

export {};
