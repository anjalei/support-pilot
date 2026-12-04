import type { SignOptions } from "jsonwebtoken";
import { z } from "zod";

const authEnvSchema = z.object({
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z
    .string()
    .regex(/^\d+[smhd]$/)
    .default("15m"),
});

export const getAuthConfig = () => {
  const result = authEnvSchema.safeParse(process.env);

  if (!result.success) {
    throw new Error(
      "Invalid authentication environment configuration. Check JWT_SECRET and JWT_EXPIRES_IN.",
    );
  }

  return {
    jwtSecret: result.data.JWT_SECRET,
    jwtExpiresIn: result.data.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  };
};
