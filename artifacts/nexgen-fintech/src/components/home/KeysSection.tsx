import { IMAGE_BASE } from "@/data/loan-content";

const KEYS = [
  {
    color: "gold",
    title: "Consent-Based CIBIL",
    tag: "Credit Report API",
    desc: "Pre-estimate locally with zero score impact. Only when you apply and consent do we fetch your bureau report.",
  },
  {
    color: "pink",
    title: "Account Aggregator",
    tag: "Paperless Income Proof",
    desc: "Encrypted consent shares your 6-month bank statements directly via the RBI-approved AA framework.",
  },
  {
    color: "teal",
    title: "Business Health (MCA)",
    tag: "MCA21 Integration",
    desc: "Used only for Business & entity LAP loans to verify director details and company standing automatically.",
  },
];

export function KeysSection() {
  return (
    <section className="kh-keys">
      <div className="kh-keys-art">
        <img
          src={`${IMAGE_BASE}keys.jpg`}
          alt="A hand holding out a ring of three keys"
          loading="lazy"
        />
      </div>
      <div className="kh-keys-copy">
        <h2 className="kf-display">
          The Krediflo Engine has three keys. You hold them.
        </h2>
        <p className="kh-lede">
          Three consent-driven data flows that eliminate repetitive PDFs and
          speed up lender review.
        </p>
        <ul>
          {KEYS.map((k) => (
            <li key={k.title}>
              <svg
                className={`is-${k.color}`}
                viewBox="0 0 32 76"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M16 0a16 16 0 0 1 5 31v45H11V31A16 16 0 0 1 16 0zm0 8a8 8 0 1 0 0 16 8 8 0 0 0 0-16z"
                />
                <path
                  d={
                    k.color === "gold"
                      ? "M21 52h10v8H21zM21 66h7v8h-7z"
                      : k.color === "pink"
                        ? "M21 48h7v8h-7zM21 62h11v12H21z"
                        : "M21 50h11v24h-5V62h-6z"
                  }
                />
              </svg>
              <div>
                <h3>{k.title}</h3>
                <p className="kh-key-tag">{k.tag}</p>
                <p>{k.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
