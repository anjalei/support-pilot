import { AppError } from "../../errors/app-error";
import { generateAccessToken } from "../../utils/jwt";
import { hashPassword } from "../../utils/password";

import { createOrganizationWithAdmin } from "./auth.repository";
import type { RegisterInput } from "./auth.schema";
import type { RegistrationResult } from "./auth.types";

interface DatabaseError extends Error {
  code?: string;
  constraint?: string;
}

export const registerOrganization = async (
  input: RegisterInput,
): Promise<RegistrationResult> => {
  // Hash before opening the transaction.
  const passwordHash = await hashPassword(input.password);

  try {
    const result = await createOrganizationWithAdmin({
      organizationName: input.organizationName,
      name: input.name,
      email: input.email,
      passwordHash,
    });

    // Generate JWT only after successful database commit.
    const token = generateAccessToken(result.user.id, {
      orgId: result.organization.id,
      membershipId: result.membership.id,
    });

    return {
      token,
      user: result.user,
      organization: result.organization,
    };
  } catch (error) {
    const dbError = error as DatabaseError;

    if (
      dbError.code === "23505" &&
      dbError.constraint === "users_email_lower_unique"
    ) {
      throw new AppError("An account with this email already exists", 409);
    }

    throw error;
  }
};
