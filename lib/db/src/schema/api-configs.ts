import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { adminsTable } from "./users";

/**
 * Dynamic external API endpoint & credential overrides managed from the Admin
 * Development tab. Secrets (`apiKeyEncrypted`, `apiSecretEncrypted`) are always
 * stored encrypted with AES-256-GCM — never plaintext.
 */
export const apiConfigsTable = pgTable("api_configs", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  provider: text("provider").notNull(),
  label: text("label").notNull(),
  description: text("description"),
  method: text("method").notNull().default("POST"),
  endpointUrl: text("endpoint_url").notNull(),
  authType: text("auth_type").notNull().default("bearer"),
  apiKeyEncrypted: text("api_key_encrypted"),
  apiSecretEncrypted: text("api_secret_encrypted"),
  updatedByAdminId: integer("updated_by_admin_id").references(() => adminsTable.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type ApiConfigRow = typeof apiConfigsTable.$inferSelect;
export type InsertApiConfigRow = typeof apiConfigsTable.$inferInsert;
