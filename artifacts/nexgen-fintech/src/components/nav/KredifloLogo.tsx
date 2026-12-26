import { Link } from "wouter";

/** The K stands in a doorway: its arm is a door leaf, half open. */
export function KredifloLogo({
  onClick,
  testId,
}: {
  onClick?: () => void;
  testId: string;
}) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className="kf-logo"
      data-testid={testId}
      aria-label="Krediflo home"
    >
      <svg viewBox="0 0 30 40" fill="none" aria-hidden="true">
        <path d="M0 0h30v40H0z" fill="#331238" />
        <path d="M5 5h20v35H5z" fill="#F3EEF5" />
        <path className="kf-logo-leaf" d="M5 5l15 5v30L5 40z" fill="#D93A73" />
        <path d="M5 5h4v35H5z" fill="#331238" />
        <path d="M9 22L22 9M11.5 20L24 36" stroke="#331238" strokeWidth="4.4" />
      </svg>
      <span>Krediflo</span>
    </Link>
  );
}
