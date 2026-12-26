import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Render, type Data } from "@puckeditor/core";
import { Skeleton } from "@/components/ui/skeleton";
import { SeoHead } from "@/components/SeoHead";
import NotFound from "@/pages/not-found";
import { puckConfig, type PuckProps } from "@/puck/config";

interface PublicCmsPage {
  slug: string;
  title: string;
  seoDescription: string | null;
  data: Data<PuckProps>;
  updatedAt: string;
}

export default function DynamicPage() {
  const { slug } = useParams<{ slug: string }>();

  const pageQuery = useQuery<{ page: PublicCmsPage }>({
    queryKey: ["public-cms-page", slug],
    enabled: Boolean(slug),
    retry: false,
    queryFn: async () => {
      const res = await fetch(`/api/pages/${encodeURIComponent(slug ?? "")}`);
      if (!res.ok) throw new Error("NOT_FOUND");
      return res.json();
    },
  });

  if (pageQuery.isLoading) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-5xl space-y-6">
        <Skeleton className="h-14 w-2/3 mx-auto" />
        <Skeleton className="h-6 w-1/2 mx-auto" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (pageQuery.isError || !pageQuery.data?.page) {
    return <NotFound />;
  }

  const page = pageQuery.data.page;

  return (
    <div className="w-full">
      <SeoHead
        title={page.title}
        description={
          page.seoDescription ||
          `${page.title} — Compare regulated Indian loan offers with Krediflo.`
        }
        path={`/p/${page.slug}`}
      />
      <Render config={puckConfig} data={page.data} />
    </div>
  );
}
