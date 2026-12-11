import { z } from "zod";

export const registerSchema = z
  .object({
    organizationName: z.string().trim().min(2).max(150),

    name: z.string().trim().min(2).max(150),

    email: z.string().trim().toLowerCase().email().max(255),

    password: z
      .string()
      .min(8)
      .refine(
        (password) => Buffer.byteLength(password, "utf8") <= 72,
        "Password must not exceed 72 bytes",
      ),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(255),

    password: z
      .string()
      .min(1)
      .refine(
        (password) => Buffer.byteLength(password, "utf8") <= 72,
        "Invalid password",
      ),

    organizationId: z.string().uuid(),
  })
  .strict();

export type LoginInput = z.infer<typeof loginSchema>;