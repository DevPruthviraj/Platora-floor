"use client";

import { Loader2 } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";

type Variant = "brand" | "accent" | "outline" | "ghost" | "soft" | "danger" | "night" | "nightGhost";
type Size = "sm" | "md" | "lg" | "xl" | "icon";

const variants: Record<Variant, string> = {
  brand: "bg-brand text-brand-ink hover:bg-brand-strong shadow-[0_8px_20px_-8px_var(--brand)]",
  accent: "bg-accent text-accent-ink hover:brightness-105 shadow-[0_8px_20px_-8px_var(--accent)]",
  outline: "border border-line bg-surface text-ink hover:bg-surface-2",
  ghost: "text-ink-2 hover:bg-surface-2 hover:text-ink",
  soft: "bg-brand-soft text-brand-strong hover:brightness-95",
  danger: "bg-rose-600 text-white hover:bg-rose-700",
  night: "bg-night-3 text-night-text border border-night-line hover:bg-night-2",
  nightGhost: "text-night-muted hover:bg-night-3 hover:text-night-text",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-sm rounded-xl gap-1.5",
  md: "h-11 px-4 text-sm rounded-2xl gap-2",
  lg: "h-12 px-5 text-[15px] rounded-2xl gap-2",
  xl: "h-14 px-6 text-base rounded-2xl gap-2.5",
  icon: "h-10 w-10 rounded-xl",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "brand", size = "md", loading, disabled, className, children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "inline-flex select-none items-center justify-center font-semibold whitespace-nowrap transition-all duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
});
