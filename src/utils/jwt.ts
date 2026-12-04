import jwt from "jsonwebtoken";
import { getAuthConfig } from "../config/auth-config";

interface AccessTokenPayload {
  orgId: string;
  membershipId: string;
}

export const generateAccessToken = (
  userId: string,
  payload: AccessTokenPayload,
): string => {
  const config = getAuthConfig();

  return jwt.sign(payload, config.jwtSecret, {
    subject: userId,
    expiresIn: config.jwtExpiresIn,
    algorithm: "HS256",
  });
};
