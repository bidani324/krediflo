import {
  pgTable,
  serial,
  text,
  jsonb,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * Visual CMS pages authored with Puck (`@puckeditor/core`).
 * Served publicly at `/p/:slug` only when `isPublished` is `true`.
 */
export const cmsPages = pgTable("cms_pages", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  seoDescription: text("seo_description"),
  data: jsonb("data").notNull(),
  isPublished: boolean("is_published").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type CmsPageRow = typeof cmsPages.$inferSelect;
export type InsertCmsPageRow = typeof cmsPages.$inferInsert;
