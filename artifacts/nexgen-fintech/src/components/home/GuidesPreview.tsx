import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { GUIDES } from "@/data/site-data";
import { IMAGE_BASE } from "@/data/loan-content";

export function GuidesPreview() {
  const [lead, ...rest] = GUIDES;
  return (
    <section className="kh-guides">
      <div className="kh-wrap">
        <div className="kh-guides-head">
          <h2 className="kf-display">Make Confident Credit Decisions</h2>
          <Link
            href="/guides"
            className="kh-textlink"
            data-testid="link-all-guides"
          >
            Browse all guides <ArrowRight aria-hidden="true" />
          </Link>
        </div>
        {lead && (
          <Link
            href={`/guides/${lead.slug}`}
            className="kh-guide-lead"
            data-testid={`card-guide-${lead.slug}`}
          >
            <span className="kh-guide-art">
              <img
                src={`${IMAGE_BASE}reading.jpg`}
                alt="A couple comparing two loan documents at their kitchen table"
                loading="lazy"
              />
            </span>
            <span className="kh-guide-body">
              <span className="kh-guide-meta">
                {lead.category}, {lead.readTime}
              </span>
              <strong className="kf-display">{lead.title}</strong>
              <span>{lead.summary}</span>
              <span className="kh-textlink">
                Read the guide <ArrowRight aria-hidden="true" />
              </span>
            </span>
          </Link>
        )}
        <div className="kh-guide-rest">
          {rest.map((g) => (
            <Link
              key={g.slug}
              href={`/guides/${g.slug}`}
              data-testid={`card-guide-${g.slug}`}
            >
              <span className="kh-guide-meta">
                {g.category}, {g.readTime}
              </span>
              <strong>{g.title}</strong>
              <span>{g.summary}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
