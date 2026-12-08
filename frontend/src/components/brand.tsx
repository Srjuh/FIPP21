import Link from "next/link";

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={`brand ${light ? "brand-light" : ""}`} aria-label="FIPP21 — início">
      <span className="brand-icon" aria-hidden="true">♠</span>
      <span>FIPP<span className="brand-number">21</span><small>BARALHO &amp; BOA COMPANHIA</small></span>
    </Link>
  );
}
