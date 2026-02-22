// middlewares/auth.middleware.ts
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";
import { ServiceResponse } from "@/common/models/serviceResponse";
import { AuthTokenPayload } from "@/common/express";
import { findUserByEmail } from "./auth.model";

const JWT_SECRET = process.env.JWT_SECRET as string;


const verifyToken = (token: string): AuthTokenPayload => {
  const decoded = jwt.verify(token, JWT_SECRET);

  if (typeof decoded === "string") {
    throw new Error("Invalid token payload");
  }

  return decoded as AuthTokenPayload;
};


export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    const response = ServiceResponse().failure(
      "Authorization token missing",
      null,
      StatusCodes.UNAUTHORIZED
    );
    return res.status(response.statusCode).send(response);
  }

  try {
    const token = authHeader.split(" ")[1];
    const decoded = verifyToken(token);

    const existingUser = await findUserByEmail(decoded.email);
    if (!existingUser) {
      const response = ServiceResponse().failure(
        "User not found",
        null,
        StatusCodes.NOT_FOUND
      );
      return res.status(response.statusCode).send(response);
    }

    req.decoded_user = decoded;
    next();
  } catch {
    const response = ServiceResponse().failure(
      "Invalid or expired token",
      null,
      StatusCodes.UNAUTHORIZED
    );
    return res.status(response.statusCode).send(response);
  }
};
