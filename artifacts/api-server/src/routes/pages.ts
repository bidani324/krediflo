/**
 * @fileoverview CMS visual page builder routes (Puck `@puckeditor/core`).
 *
 * Public:
 *   GET    /api/pages/:slug          — fetch a published page (404 if missing or draft)
 *
 * Admin-protected (`requireAdmin`):
 *   GET    /api/admin/pages          — list all pages (metadata only)
 *   GET    /api/admin/pages/:slug    — fetch a single page including Puck `data` JSON
 *   POST   /api/admin/pages          — create or update (upsert) a page by `slug`
 *   DELETE /api/admin/pages/:slug    — delete a page by `slug`
 */

import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod/v4";
import { db, cmsPages } from "@workspace/db";
import { requireAdmin } from "../middleware/auth";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_DATA_BYTES = 512 * 1024; // 512 KB cap for Puck JSON payload

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Slug is required")
  .max(120, "Slug must be 120 characters or fewer")
  .regex(
    SLUG_RE,
    "Slug must contain only lowercase letters, numbers, and single hyphens",
  );

const upsertPageSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(1, "Title is required").max(200),
  seoDescription: z.string().trim().max(320).nullable().optional(),
  data: z
    .record(z.string(), z.unknown())
    .default({ content: [], root: { props: {} } })
    .refine(
      (val) => Buffer.byteLength(JSON.stringify(val), "utf8") <= MAX_DATA_BYTES,
      "Page content exceeds the 512 KB limit",
    ),
  isPublished: z.boolean().optional(),
});

/* ─── Public endpoint ─────────────────────────────────────────────────────── */

router.get("/pages/:slug", async (req, res): Promise<void> => {
  const parsedSlug = slugSchema.safeParse(req.params.slug);
  if (!parsedSlug.success) {
    res.status(404).json({ error: "Page not found" });
    return;
  }

  try {
    const [page] = await db
      .select({
        id: cmsPages.id,
        slug: cmsPages.slug,
        title: cmsPages.title,
        seoDescription: cmsPages.seoDescription,
        data: cmsPages.data,
        isPublished: cmsPages.isPublished,
        createdAt: cmsPages.createdAt,
        updatedAt: cmsPages.updatedAt,
      })
      .from(cmsPages)
      .where(
        and(
          eq(cmsPages.slug, parsedSlug.data),
          eq(cmsPages.isPublished, true),
        ),
      )
      .limit(1);

    if (!page) {
      res.status(404).json({ error: "Page not found" });
      return;
    }

    res.json({ page });
  } catch (err) {
    logger.error({ err, slug: parsedSlug.data }, "Failed to fetch CMS page");
    res.status(500).json({ error: "Failed to load page" });
  }
});

/* ─── Admin endpoints ─────────────────────────────────────────────────────── */

router.get("/admin/pages", requireAdmin, async (_req, res): Promise<void> => {
  try {
    const pages = await db
      .select({
        id: cmsPages.id,
        slug: cmsPages.slug,
        title: cmsPages.title,
        seoDescription: cmsPages.seoDescription,
        isPublished: cmsPages.isPublished,
        createdAt: cmsPages.createdAt,
        updatedAt: cmsPages.updatedAt,
      })
      .from(cmsPages)
      .orderBy(desc(cmsPages.updatedAt));

    res.json({ pages });
  } catch (err) {
    logger.error({ err }, "Failed to list CMS pages");
    res.status(500).json({ error: "Failed to load pages" });
  }
});

router.get(
  "/admin/pages/:slug",
  requireAdmin,
  async (req, res): Promise<void> => {
    const parsedSlug = slugSchema.safeParse(req.params.slug);
    if (!parsedSlug.success) {
      res.status(400).json({ error: "Invalid page slug" });
      return;
    }

    try {
      const [page] = await db
        .select()
        .from(cmsPages)
        .where(eq(cmsPages.slug, parsedSlug.data))
        .limit(1);

      if (!page) {
        res.status(404).json({ error: "Page not found" });
        return;
      }

      res.json({ page });
    } catch (err) {
      logger.error({ err, slug: parsedSlug.data }, "Failed to get CMS page");
      res.status(500).json({ error: "Failed to load page" });
    }
  },
);

router.post("/admin/pages", requireAdmin, async (req, res): Promise<void> => {
  const parsed = upsertPageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Validation failed",
      details: parsed.error.issues,
    });
    return;
  }

  const { slug, title, seoDescription, data, isPublished } = parsed.data;
  const now = new Date();

  try {
    const [existing] = await db
      .select({ id: cmsPages.id, isPublished: cmsPages.isPublished })
      .from(cmsPages)
      .where(eq(cmsPages.slug, slug))
      .limit(1);

    const nextPublished =
      isPublished !== undefined ? isPublished : (existing?.isPublished ?? false);

    const [page] = await db
      .insert(cmsPages)
      .values({
        slug,
        title,
        seoDescription: seoDescription?.trim() || null,
        data,
        isPublished: nextPublished,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: cmsPages.slug,
        set: {
          title,
          seoDescription: seoDescription?.trim() || null,
          data,
          isPublished: nextPublished,
          updatedAt: now,
        },
      })
      .returning();

    res.status(existing ? 200 : 201).json({ ok: true, page });
  } catch (err) {
    logger.error({ err, slug }, "Failed to save CMS page");
    res.status(500).json({
      error: "Could not save page. Ensure the database schema is pushed.",
    });
  }
});

router.delete(
  "/admin/pages/:slug",
  requireAdmin,
  async (req, res): Promise<void> => {
    const parsedSlug = slugSchema.safeParse(req.params.slug);
    if (!parsedSlug.success) {
      res.status(400).json({ error: "Invalid page slug" });
      return;
    }

    try {
      const [deleted] = await db
        .delete(cmsPages)
        .where(eq(cmsPages.slug, parsedSlug.data))
        .returning({ id: cmsPages.id, slug: cmsPages.slug });

      if (!deleted) {
        res.status(404).json({ error: "Page not found" });
        return;
      }

      res.json({ ok: true, deleted });
    } catch (err) {
      logger.error({ err, slug: parsedSlug.data }, "Failed to delete CMS page");
      res.status(500).json({ error: "Could not delete page" });
    }
  },
);

export default router;
