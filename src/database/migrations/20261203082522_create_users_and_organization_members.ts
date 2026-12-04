import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  // 1. Users: people who can log in to SupportPilot.
  await knex.schema.createTable("users", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));

    table.string("name", 150).notNullable();
    table.string("email", 255).notNullable();
    table.string("password_hash", 255).notNullable();

    table
      .timestamp("created_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());

    table
      .timestamp("updated_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
  });

  // Email uniqueness is case-insensitive.
  await knex.raw(`
    CREATE UNIQUE INDEX users_email_lower_unique
    ON users (LOWER(email))
  `);

  // 2. Organization membership:
  // Connects users to organizations and defines their permissions.
  await knex.schema.createTable("organization_members", (table) => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));

    table
      .uuid("organization_id")
      .notNullable()
      .references("id")
      .inTable("organizations")
      .onDelete("CASCADE");

    table
      .uuid("user_id")
      .notNullable()
      .references("id")
      .inTable("users")
      .onDelete("CASCADE");

    table.string("role", 30).notNullable();

    // Fail-safe default: a new membership cannot log in
    // until explicitly activated.
    table.string("status", 30).notNullable().defaultTo("invited");

    table
      .timestamp("created_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());

    table
      .timestamp("updated_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());

    table.unique(
      ["organization_id", "user_id"],
      "organization_members_org_user_unique",
    );

    table.index(["user_id"]);
    table.index(
      ["organization_id", "status"],
      "organization_members_org_status_idx",
    );
  });

  // Restrict roles and membership statuses at database level.
  await knex.raw(`
    ALTER TABLE organization_members
    ADD CONSTRAINT organization_members_role_check
    CHECK (role IN ('org_admin', 'manager', 'agent'))
  `);

  await knex.raw(`
    ALTER TABLE organization_members
    ADD CONSTRAINT organization_members_status_check
    CHECK (status IN ('invited', 'active', 'suspended'))
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("organization_members");
  await knex.raw("DROP INDEX IF EXISTS users_email_lower_unique");
  await knex.schema.dropTableIfExists("users");
}
