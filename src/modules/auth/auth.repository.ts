import { randomUUID } from "node:crypto";
import type { Knex } from "knex";

import database from "../../config/database";

interface CreateRegistrationData {
  organizationName: string;
  name: string;
  email: string;
  passwordHash: string;
}

interface OrganizationRecord {
  id: string;
  name: string;
  slug: string;
}

interface UserRecord {
  id: string;
  name: string;
  email: string;
}

interface MembershipRecord {
  id: string;
}
export interface UserAuthRecord {
  id: string;
  name: string;
  email: string;
  password_hash: string;
}

export interface ActiveMembershipRecord {
  id: string;
  role: "org_admin" | "manager" | "agent";
  organization_id: string;
  organization_name: string;
  organization_slug: string;
}

export const findUserByEmail = async (
  email: string,
): Promise<UserAuthRecord | undefined> => {
  return database("users")
    .select("id", "name", "email", "password_hash")
    .whereRaw("LOWER(email) = ?", [email])
    .first();
};

export const findActiveMembership = async (
  userId: string,
  organizationId: string,
): Promise<ActiveMembershipRecord | undefined> => {
  return database("organization_members as membership")
    .join(
      "organizations as organization",
      "membership.organization_id",
      "organization.id",
    )
    .select(
      "membership.id",
      "membership.role",
      "organization.id as organization_id",
      "organization.name as organization_name",
      "organization.slug as organization_slug",
    )
    .where({
      "membership.user_id": userId,
      "membership.organization_id": organizationId,
      "membership.status": "active",
    })
    .first();
};
const createOrganizationSlug = (name: string): string => {
  const base = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 130);

  return `${base || "organization"}-${randomUUID().slice(0, 8)}`;
};

export const createOrganizationWithAdmin = async (
  data: CreateRegistrationData,
): Promise<{
  organization: OrganizationRecord;
  user: UserRecord;
  membership: MembershipRecord;
}> => {
  return database.transaction(async (trx: Knex.Transaction) => {
    // 1. Create organization
    const [organization] = await trx("organizations")
      .insert({
        name: data.organizationName,
        slug: createOrganizationSlug(data.organizationName),
      })
      .returning(["id", "name", "slug"]);

    // 2. Create admin user
    const [user] = await trx("users")
      .insert({
        name: data.name,
        email: data.email,
        password_hash: data.passwordHash,
      })
      .returning(["id", "name", "email"]);

    // 3. Create active organization admin membership
    const [membership] = await trx("organization_members")
      .insert({
        organization_id: organization.id,
        user_id: user.id,
        role: "org_admin",
        status: "active",
      })
      .returning(["id"]);

    return {
      organization,
      user,
      membership,
    };
  });
};
