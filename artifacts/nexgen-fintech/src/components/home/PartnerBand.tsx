import { useState } from "react";
import { Link } from "wouter";
import { ArrowRight, Pause, Play } from "lucide-react";
import { LENDING_PARTNERS } from "@/data/site-data";

export function PartnerBand() {
  const [paused, setPaused] = useState(false);
  return (
    <section className="kh-partners" aria-label="Lending partners">
      <div className="kh-partners-head">
        <p>Leading banks, HFCs &amp; NBFCs</p>
        <Link href="/lending-partners" data-testid="link-rate-matrix">
          View full rate matrix <ArrowRight aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={() => setPaused((v) => !v)}
          aria-label={paused ? "Play partner list" : "Pause partner list"}
          data-testid="button-pause-partners"
        >
          {paused ? <Play /> : <Pause />}
        </button>
      </div>
      <div className="kh-marquee">
        <div
          className={`kh-track animate-marquee ${paused ? "is-paused" : ""}`}
        >
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1}>
              {LENDING_PARTNERS.map((b) => (
                <li key={b.name}>
                  {b.name}
                  {!b.name.includes(b.category) && <small>{b.category}</small>}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
