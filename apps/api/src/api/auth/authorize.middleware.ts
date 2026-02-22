// middlewares/authorize.middleware.ts
import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import { ServiceResponse } from "@/common/models/serviceResponse";
import { findUserByEmail } from "./auth.model";
import {  UserRole } from "@/common/constants/user";

/**
 * Role-based authorization middleware
 */
export const authorizeRoles =
  (...allowedRoles: UserRole[]) =>
  async (req: Request, res: Response, next: NextFunction) => {
    if (!req.decoded_user) {
      const response = ServiceResponse().failure(
        "Unauthorized",
        null,
        StatusCodes.UNAUTHORIZED
      );
      return res.status(response.statusCode).send(response);
    }

    const user = await findUserByEmail(req.decoded_user.email);

    if (!user || !allowedRoles.includes(user.role)) {
      const response = ServiceResponse().failure(
        "User not authorized",
        null,
        StatusCodes.FORBIDDEN
      );
      return res.status(response.statusCode).send(response);
    }

    next();
  };
