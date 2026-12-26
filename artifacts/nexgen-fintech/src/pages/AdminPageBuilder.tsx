import { useEffect, useState } from "react";
import { Link, useParams } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Puck, type Data } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import { toast } from "sonner";
import {
  ArrowLeft,
  ExternalLink,
  Loader2,
  Settings2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  DEFAULT_PUCK_DATA,
  puckConfig,
  type PuckProps,
} from "@/puck/config";

interface CmsPageFull {
  id: number;
  slug: string;
  title: string;
  seoDescription: string | null;
  data: Data<PuckProps>;
  isPublished: boolean;
  updatedAt: string;
}

export default function AdminPageBuilder() {
  const { slug } = useParams<{ slug: string }>();
  const qc = useQueryClient();

  const [metaOpen, setMetaOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [isPublished, setIsPublished] = useState(false);
  const [draftData, setDraftData] = useState<Data<PuckProps>>(DEFAULT_PUCK_DATA);

  const pageQuery = useQuery<{ page: CmsPageFull }>({
    queryKey: ["admin-cms-page", slug],
    enabled: Boolean(slug),
    queryFn: async () => {
      const res = await fetch(
        `/api/admin/pages/${encodeURIComponent(slug ?? "")}`,
        { credentials: "include" },
      );
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error ?? "Failed to load page");
      return payload;
    },
  });

  useEffect(() => {
    const page = pageQuery.data?.page;
    if (!page) return;
    setTitle(page.title);
    setSeoDescription(page.seoDescription ?? "");
    setIsPublished(page.isPublished);
    const loadedData =
      page.data && Array.isArray(page.data.content)
        ? page.data
        : DEFAULT_PUCK_DATA;
    setDraftData(loadedData);
  }, [pageQuery.data?.page]);

  const saveMutation = useMutation({
    mutationFn: async (overrides?: {
      data?: Data<PuckProps>;
      title?: string;
      seoDescription?: string;
      isPublished?: boolean;
    }) => {
      const nextData = overrides?.data ?? draftData;
      const nextTitle = (overrides?.title ?? title).trim() || slug || "Untitled";
      const nextSeo = (overrides?.seoDescription ?? seoDescription).trim();
      const nextPublished = overrides?.isPublished ?? isPublished;

      const res = await fetch("/api/admin/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          slug,
          title: nextTitle,
          seoDescription: nextSeo || null,
          data: nextData,
          isPublished: nextPublished,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error ?? "Failed to save page");
      return payload.page as CmsPageFull;
    },
    onSuccess: (saved) => {
      setTitle(saved.title);
      setSeoDescription(saved.seoDescription ?? "");
      setIsPublished(saved.isPublished);
      setDraftData(saved.data);
      qc.invalidateQueries({ queryKey: ["admin-cms-pages"] });
      qc.invalidateQueries({ queryKey: ["admin-cms-page", slug] });
      toast.success(
        saved.isPublished ? "Published & saved" : "Draft saved",
        {
          description: saved.isPublished
            ? `Live at /p/${saved.slug}`
            : `Saved changes to "${saved.title}".`,
        },
      );
    },
    onError: (err: Error) => {
      toast.error("Save failed", { description: err.message });
    },
  });

  if (pageQuery.isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin" /> Loading visual editor…
      </div>
    );
  }

  if (pageQuery.isError || !pageQuery.data?.page) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-lg text-center space-y-4">
        <h1 className="text-2xl font-bold">Page not found</h1>
        <p className="text-sm text-muted-foreground">
          {(pageQuery.error as Error | null)?.message ??
            "This CMS page could not be loaded."}
        </p>
        <Button asChild variant="outline">
          <Link href="/admin/pages">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Pages
          </Link>
        </Button>
      </div>
    );
  }

  const loadedKey = `${pageQuery.data.page.id}-${pageQuery.data.page.slug}`;

  return (
    <div className="flex flex-col min-h-[calc(100vh-4rem)] bg-background">
      {/* Sticky builder toolbar */}
      <div className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Button asChild variant="ghost" size="sm" className="gap-1.5 shrink-0">
            <Link href="/admin/pages">
              <ArrowLeft className="w-4 h-4" /> Pages
            </Link>
          </Button>
          <div className="h-5 w-px bg-border hidden sm:block" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-semibold text-sm truncate">{title}</h1>
              <Badge
                variant={isPublished ? "default" : "secondary"}
                className={
                  isPublished
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/15 text-[10px]"
                    : "text-[10px]"
                }
              >
                {isPublished ? "Published" : "Draft"}
              </Badge>
            </div>
            <p className="text-[11px] font-mono text-muted-foreground truncate">
              /p/{slug}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <Switch
              checked={isPublished}
              disabled={saveMutation.isPending}
              onCheckedChange={(checked) => {
                setIsPublished(checked);
                saveMutation.mutate({ isPublished: checked });
              }}
            />
            <span>{isPublished ? "Published" : "Draft"}</span>
          </label>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5 h-8"
            onClick={() => setMetaOpen(true)}
          >
            <Settings2 className="w-3.5 h-3.5" /> Page SEO
          </Button>

          {isPublished && (
            <Button asChild variant="outline" size="sm" className="gap-1.5 h-8">
              <a
                href={`/p/${slug}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="w-3.5 h-3.5" /> View Live
              </a>
            </Button>
          )}
        </div>
      </div>

      {/* Puck visual editor */}
      <div className="flex-1 min-h-[700px]">
        <Puck
          key={loadedKey}
          config={puckConfig}
          data={draftData}
          onChange={(nextData) => setDraftData(nextData as Data<PuckProps>)}
          onPublish={(publishedData) => {
            saveMutation.mutate({
              data: publishedData as Data<PuckProps>,
            });
          }}
          headerTitle={title}
        />
      </div>

      {/* Edit Title & SEO Description Dialog */}
      <Dialog open={metaOpen} onOpenChange={setMetaOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Page Metadata &amp; SEO</DialogTitle>
            <DialogDescription>
              Update the browser title and meta description for{" "}
              <code className="font-mono text-xs">/p/{slug}</code>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="meta-title">Page Title</Label>
              <Input
                id="meta-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="meta-seo">SEO Description</Label>
              <Textarea
                id="meta-seo"
                rows={3}
                maxLength={320}
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMetaOpen(false)}>
              Close
            </Button>
            <Button
              disabled={saveMutation.isPending || !title.trim()}
              onClick={() => {
                saveMutation.mutate({ title, seoDescription });
                setMetaOpen(false);
              }}
            >
              {saveMutation.isPending && (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              )}
              Save Metadata
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
