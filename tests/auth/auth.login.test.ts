import { beforeEach, describe, expect, it, vi } from "vitest";

import { loginOrganization } from "../../src/modules/auth/auth.service";

import {
  findUserByEmail,
  findActiveMembership,
} from "../../src/modules/auth/auth.repository";

import { comparePassword } from "../../src/utils/password";
import { generateAccessToken } from "../../src/utils/jwt";

vi.mock("../../src/modules/auth/auth.repository", () => ({
  createOrganizationWithAdmin: vi.fn(),
  findUserByEmail: vi.fn(),
  findActiveMembership: vi.fn(),
}));

vi.mock("../../src/utils/password", () => ({
  hashPassword: vi.fn(),
  comparePassword: vi.fn(),
}));

vi.mock("../../src/utils/jwt", () => ({
  generateAccessToken: vi.fn(),
}));

describe("loginOrganization", () => {
  const input = {
    email: "anjali@example.com",
    password: "securepassword123",
    organizationId: "org-123",
  };

  const user = {
    id: "user-123",
    name: "Anjali",
    email: "anjali@example.com",
    password_hash: "hashed-password",
  };

  const membership = {
    id: "membership-123",
    role: "org_admin" as const,
    organization_id: "org-123",
    organization_name: "Acme Technologies",
    organization_slug: "acme-technologies-12345678",
  };

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("should successfully log in an active organization member", async () => {
    vi.mocked(findUserByEmail).mockResolvedValue(user);
    vi.mocked(comparePassword).mockResolvedValue(true);
    vi.mocked(findActiveMembership).mockResolvedValue(membership);
    vi.mocked(generateAccessToken).mockReturnValue("mock-jwt-token");

    const result = await loginOrganization(input);

    expect(findUserByEmail).toHaveBeenCalledWith(input.email);

    expect(comparePassword).toHaveBeenCalledWith(
      input.password,
      user.password_hash,
    );

    expect(findActiveMembership).toHaveBeenCalledWith(
      user.id,
      input.organizationId,
    );

    expect(generateAccessToken).toHaveBeenCalledWith(user.id, {
      orgId: membership.organization_id,
      membershipId: membership.id,
    });

    expect(result.token).toBe("mock-jwt-token");
    expect(result.role).toBe("org_admin");
    expect(result.organization.name).toBe("Acme Technologies");

    expect(result.user).not.toHaveProperty("password_hash");
  });

  it("should reject an unknown email", async () => {
    vi.mocked(findUserByEmail).mockResolvedValue(undefined);

    await expect(loginOrganization(input)).rejects.toMatchObject({
      statusCode: 401,
      message: "Invalid email, password, or organization",
    });

    expect(comparePassword).not.toHaveBeenCalled();
  });

  it("should reject an incorrect password", async () => {
    vi.mocked(findUserByEmail).mockResolvedValue(user);
    vi.mocked(comparePassword).mockResolvedValue(false);

    await expect(loginOrganization(input)).rejects.toMatchObject({
      statusCode: 401,
    });

    expect(findActiveMembership).not.toHaveBeenCalled();
  });

  it("should reject an inactive or nonexistent membership", async () => {
    vi.mocked(findUserByEmail).mockResolvedValue(user);
    vi.mocked(comparePassword).mockResolvedValue(true);
    vi.mocked(findActiveMembership).mockResolvedValue(undefined);

    await expect(loginOrganization(input)).rejects.toMatchObject({
      statusCode: 401,
    });

    expect(generateAccessToken).not.toHaveBeenCalled();
  });
});
