import type { BrandProfile } from "@/lib/types";

const HEX = /^#[0-9a-fA-F]{6}$/;
const safe = (value: string, fallback: string) => (HEX.test(value) ? value : fallback);

/**
 * Applies a tenant's brand colours as CSS variables on a wrapper element.
 * Only validated hex tokens are accepted — tenants can never inject arbitrary CSS.
 */
export function BrandTheme({ brand, children, className }: { brand: BrandProfile; children: React.ReactNode; className?: string }) {
  const c = brand.colors;
  const style = {
    "--brand": safe(c.brand, "#135241"),
    "--brand-strong": safe(c.brandStrong, "#0e362d"),
    "--brand-soft": safe(c.brandSoft, "#d5eae2"),
    "--brand-ink": safe(c.brandInk, "#ffffff"),
    "--accent": safe(c.accent, "#f9a225"),
    "--accent-ink": safe(c.accentInk, "#3b1d06"),
  } as React.CSSProperties;
  return (
    <div style={style} className={className}>
      {children}
    </div>
  );
}

export function BrandLogo({ brand, className }: { brand: Pick<BrandProfile, "logoUrl" | "name">; className?: string }) {
  // Plain <img>: tenant logos are SVG/PNG from our own storage; next/image adds no value for tiny SVGs.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={brand.logoUrl} alt={`${brand.name} logo`} className={className} />;
}

/** Platora's own mark — used on staff screens and the launcher. */
export function PlatoraMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="9" fill="#135241" />
      <path d="M10 23V9h6.5a5 5 0 0 1 0 10H13" stroke="#f9a225" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="22.5" cy="23" r="1.8" fill="#a9d4c4" />
    </svg>
  );
}
