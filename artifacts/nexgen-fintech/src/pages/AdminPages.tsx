import { useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  ArrowLeft,
  ExternalLink,
  FilePlus2,
  LayoutTemplate,
  Loader2,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_PUCK_DATA } from "@/puck/config";

interface CmsPageSummary {
  id: number;
  slug: string;
  title: string;
  seoDescription: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export default function AdminPages() {
  const [, navigate] = useLocation();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CmsPageSummary | null>(null);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [seoDescription, setSeoDescription] = useState("");

  const pagesQuery = useQuery<{ pages: CmsPageSummary[] }>({
    queryKey: ["admin-cms-pages"],
    queryFn: async () => {
      const res = await fetch("/api/admin/pages", { credentials: "include" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Failed to load pages");
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const cleanSlug = slugify(slug || title);
      const res = await fetch("/api/admin/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title: title.trim(),
          slug: cleanSlug,
          seoDescription: seoDescription.trim() || null,
          data: DEFAULT_PUCK_DATA,
          isPublished: false,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error ?? "Failed to create page");
      return payload.page as CmsPageSummary;
    },
    onSuccess: (page) => {
      qc.invalidateQueries({ queryKey: ["admin-cms-pages"] });
      toast.success("Page created", {
        description: `Opening visual editor for "${page.title}".`,
      });
      setCreateOpen(false);
      setTitle("");
      setSlug("");
      setSlugEdited(false);
      setSeoDescription("");
      navigate(`/admin/pages/${page.slug}/edit`);
    },
    onError: (err: Error) => {
      toast.error("Could not create page", { description: err.message });
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: async ({
      page,
      nextPublished,
    }: {
      page: CmsPageSummary;
      nextPublished: boolean;
    }) => {
      // Load full Puck data first so toggling status preserves layout content
      const getRes = await fetch(
        `/api/admin/pages/${encodeURIComponent(page.slug)}`,
        { credentials: "include" },
      );
      const getData = await getRes.json().catch(() => ({}));
      if (!getRes.ok || !getData.page) {
        throw new Error(getData.error ?? "Failed to load page content");
      }
      const res = await fetch("/api/admin/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          slug: page.slug,
          title: getData.page.title,
          seoDescription: getData.page.seoDescription,
          data: getData.page.data,
          isPublished: nextPublished,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error ?? "Failed to update status");
      return payload.page as CmsPageSummary;
    },
    onSuccess: (page) => {
      qc.invalidateQueries({ queryKey: ["admin-cms-pages"] });
      toast.success(page.isPublished ? "Page published" : "Moved to draft", {
        description: page.isPublished
          ? `Live at /p/${page.slug}`
          : `"${page.title}" is now hidden from visitors.`,
      });
    },
    onError: (err: Error) => {
      toast.error("Status update failed", { description: err.message });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (target: CmsPageSummary) => {
      const res = await fetch(
        `/api/admin/pages/${encodeURIComponent(target.slug)}`,
        { method: "DELETE", credentials: "include" },
      );
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error ?? "Failed to delete page");
      return target;
    },
    onSuccess: (target) => {
      qc.invalidateQueries({ queryKey: ["admin-cms-pages"] });
      toast.success("Page deleted", { description: `Removed /p/${target.slug}` });
      setDeleteTarget(null);
    },
    onError: (err: Error) => {
      toast.error("Delete failed", { description: err.message });
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = pagesQuery.data?.pages ?? [];
    if (!q) return list;
    return list.filter(
      (p) =>
        p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q),
    );
  }, [pagesQuery.data?.pages, search]);

  return (
    <div className="container mx-auto px-4 py-10 max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Admin Dashboard
          </Link>
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
              <LayoutTemplate className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Page Builder</h1>
              <p className="text-sm text-muted-foreground">
                Create, edit, and publish landing pages visually at{" "}
                <code className="font-mono text-xs">/p/:slug</code>
              </p>
            </div>
          </div>
        </div>

        <Button
          onClick={() => setCreateOpen(true)}
          className="gap-2 shrink-0"
          data-testid="button-new-cms-page"
        >
          <FilePlus2 className="w-4 h-4" /> Create New Page
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
        <Input
          placeholder="Search pages by title or slug..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      <Card className="border-border overflow-hidden">
        {pagesQuery.isLoading ? (
          <CardContent className="p-6 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        ) : pagesQuery.isError ? (
          <CardContent className="p-10 text-center space-y-2">
            <p className="font-semibold text-destructive">
              Could not load CMS pages
            </p>
            <p className="text-sm text-muted-foreground">
              {(pagesQuery.error as Error).message}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => pagesQuery.refetch()}
            >
              Retry
            </Button>
          </CardContent>
        ) : filtered.length === 0 ? (
          <CardContent className="p-12 text-center space-y-3">
            <LayoutTemplate className="w-9 h-9 text-muted-foreground mx-auto" />
            <h2 className="font-semibold text-lg">
              {search ? "No matching pages" : "No pages created yet"}
            </h2>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
              {search
                ? "Try clearing your search query."
                : "Build marketing campaigns and city-specific loan pages with drag-and-drop Krediflo blocks."}
            </p>
            {!search && (
              <Button size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5">
                <FilePlus2 className="w-4 h-4" /> Create Your First Page
              </Button>
            )}
          </CardContent>
        ) : (
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="px-4 py-3">Page Title</TableHead>
                <TableHead className="px-4 py-3">URL Slug</TableHead>
                <TableHead className="px-4 py-3">Status</TableHead>
                <TableHead className="px-4 py-3">Published</TableHead>
                <TableHead className="px-4 py-3">Updated</TableHead>
                <TableHead className="px-4 py-3 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((page) => (
                <TableRow key={page.slug}>
                  <TableCell className="px-4 py-3 font-medium">
                    {page.title}
                  </TableCell>
                  <TableCell className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    /p/{page.slug}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <Badge
                      variant={page.isPublished ? "default" : "secondary"}
                      className={
                        page.isPublished
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/15"
                          : ""
                      }
                    >
                      {page.isPublished ? "Published" : "Draft"}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <Switch
                      aria-label={`Toggle publish status for ${page.title}`}
                      checked={page.isPublished}
                      disabled={togglePublishMutation.isPending}
                      onCheckedChange={(checked) =>
                        togglePublishMutation.mutate({
                          page,
                          nextPublished: checked,
                        })
                      }
                    />
                  </TableCell>
                  <TableCell className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                    {format(new Date(page.updatedAt), "dd MMM yyyy, HH:mm")}
                  </TableCell>
                  <TableCell className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button asChild variant="outline" size="sm" className="gap-1.5 h-8">
                        <Link href={`/admin/pages/${page.slug}/edit`}>
                          <Pencil className="w-3.5 h-3.5" /> Edit
                        </Link>
                      </Button>
                      {page.isPublished && (
                        <Button asChild variant="ghost" size="sm" className="gap-1 h-8">
                          <a
                            href={`/p/${page.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" /> View Live
                          </a>
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(page)}
                        aria-label={`Delete ${page.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Create New Page Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Page</DialogTitle>
            <DialogDescription>
              Start a blank draft and design it visually with Puck.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4 py-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!title.trim() || !slugify(slug || title)) return;
              createMutation.mutate();
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="cms-title">Page Title</Label>
              <Input
                id="cms-title"
                required
                placeholder="e.g. Home Loans in Delhi NCR"
                value={title}
                onChange={(e) => {
                  const val = e.target.value;
                  setTitle(val);
                  if (!slugEdited) setSlug(slugify(val));
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cms-slug">URL Slug</Label>
              <div className="flex items-center rounded-md border border-input bg-muted/40 overflow-hidden">
                <span className="px-2.5 text-xs text-muted-foreground font-mono border-r border-input py-2">
                  /p/
                </span>
                <Input
                  id="cms-slug"
                  required
                  placeholder="home-loans-delhi"
                  value={slug}
                  onChange={(e) => {
                    setSlugEdited(true);
                    setSlug(slugify(e.target.value));
                  }}
                  className="border-0 bg-transparent font-mono text-sm focus-visible:ring-0"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cms-desc">SEO Description (optional)</Label>
              <Textarea
                id="cms-desc"
                rows={3}
                maxLength={320}
                placeholder="Compare lowest home loan rates in Delhi NCR from 40+ partner lenders..."
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  createMutation.isPending ||
                  !title.trim() ||
                  !slugify(slug || title)
                }
              >
                {createMutation.isPending && (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                )}
                Create &amp; Open Editor
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete page?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes{" "}
              <strong>{deleteTarget?.title}</strong> (
              <code className="font-mono text-xs">/p/{deleteTarget?.slug}</code>
              ). This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() =>
                deleteTarget && deleteMutation.mutate(deleteTarget)
              }
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete Page"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
