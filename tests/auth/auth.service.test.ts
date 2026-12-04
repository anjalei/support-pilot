import { beforeEach, describe, expect, it, vi } from "vitest";

import { registerOrganization } from "../../src/modules/auth/auth.service";
import { createOrganizationWithAdmin } from "../../src/modules/auth/auth.repository";
import { hashPassword } from "../../src/utils/password";
import { generateAccessToken } from "../../src/utils/jwt";

vi.mock("../../src/modules/auth/auth.repository", () => ({
  createOrganizationWithAdmin: vi.fn(),
}));

vi.mock("../../src/utils/password", () => ({
  hashPassword: vi.fn(),
}));

vi.mock("../../src/utils/jwt", () => ({
  generateAccessToken: vi.fn(),
}));

describe("registerOrganization", () => {
  const input = {
    organizationName: "Acme Technologies",
    name: "Anjali",
    email: "anjali@acme.com",
    password: "securepassword123",
  };

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("should register an organization and its first admin", async () => {
    vi.mocked(hashPassword).mockResolvedValue("hashed-password");

    vi.mocked(createOrganizationWithAdmin).mockResolvedValue({
      organization: {
        id: "org-123",
        name: "Acme Technologies",
        slug: "acme-technologies-12345678",
      },
      user: {
        id: "user-123",
        name: "Anjali",
        email: "anjali@acme.com",
      },
      membership: {
        id: "membership-123",
      },
    });

    vi.mocked(generateAccessToken).mockReturnValue("mock-jwt-token");

    const result = await registerOrganization(input);

    expect(hashPassword).toHaveBeenCalledWith(input.password);

    expect(createOrganizationWithAdmin).toHaveBeenCalledWith({
      organizationName: input.organizationName,
      name: input.name,
      email: input.email,
      passwordHash: "hashed-password",
    });

    expect(generateAccessToken).toHaveBeenCalledWith("user-123", {
      orgId: "org-123",
      membershipId: "membership-123",
    });

    expect(result.token).toBe("mock-jwt-token");
    expect(result.user.email).toBe("anjali@acme.com");
    expect(result.organization.id).toBe("org-123");

    expect(result.user).not.toHaveProperty("password_hash");
  });

  it("should reject duplicate email registration", async () => {
    vi.mocked(hashPassword).mockResolvedValue("hashed-password");

    const databaseError = Object.assign(new Error("Duplicate email"), {
      code: "23505",
      constraint: "users_email_lower_unique",
    });

    vi.mocked(createOrganizationWithAdmin).mockRejectedValue(databaseError);

    await expect(registerOrganization(input)).rejects.toMatchObject({
      statusCode: 409,
      message: "An account with this email already exists",
    });

    expect(generateAccessToken).not.toHaveBeenCalled();
  });

  it("should not generate a token if registration fails", async () => {
    vi.mocked(hashPassword).mockResolvedValue("hashed-password");

    vi.mocked(createOrganizationWithAdmin).mockRejectedValue(
      new Error("Database unavailable"),
    );

    await expect(registerOrganization(input)).rejects.toThrow(
      "Database unavailable",
    );

    expect(generateAccessToken).not.toHaveBeenCalled();
  });
});
