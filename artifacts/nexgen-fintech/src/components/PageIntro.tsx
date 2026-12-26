import type { LucideIcon } from "lucide-react";

interface PageIntroProps {
  icon: LucideIcon;
  label: string;
  title: string;
  description: string;
  size?: "reading" | "guides" | "directory";
}

const widths = {
  reading: "max-w-4xl",
  guides: "max-w-5xl",
  directory: "max-w-6xl",
};

export function PageIntro({
  icon: Icon,
  label,
  title,
  description,
  size = "reading",
}: PageIntroProps) {
  return (
    <section className="page-intro page-enter border-b bg-muted/40">
      <div className={`mx-auto px-5 py-12 md:py-16 ${widths[size]}`}>
        <div className="section-label flex items-center gap-2">
          <Icon className="h-4 w-4 shrink-0" />
          {label}
        </div>
        <h1 className="page-title mt-4 text-balance">{title}</h1>
        <p className="mt-4 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground md:text-lg">
          {description}
        </p>
      </div>
    </section>
  );
}
