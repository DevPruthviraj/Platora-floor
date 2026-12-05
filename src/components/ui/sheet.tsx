"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId } from "react";
import { cn } from "@/lib/utils";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  tone?: "light" | "night";
  size?: "md" | "lg";
}

/**
 * Bottom sheet on phones, centred dialog on tablets/desktop (Uber Eats / Swiggy pattern).
 * Locks body scroll and closes on Escape / backdrop tap.
 */
export function Sheet({ open, onClose, title, description, children, footer, className, tone = "light", size = "md" }: SheetProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const night = tone === "night";

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            className={cn(
              "relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px]",
              size === "lg" ? "sm:max-w-2xl" : "sm:max-w-lg",
              night ? "bg-night-1 text-night-text ring-1 ring-night-line" : "bg-surface text-ink",
              className,
            )}
            initial={{ y: "100%", opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 320 }}
          >
            <div className={cn("mx-auto mt-2.5 h-1.5 w-10 rounded-full sm:hidden", night ? "bg-night-line" : "bg-line")} />
            {(title || description) && (
              <div className="flex items-start gap-3 px-5 pt-4 pb-2 sm:px-6 sm:pt-6">
                <div className="min-w-0 flex-1">
                  {title && (
                    <h2 id={titleId} className="text-lg font-bold leading-tight">
                      {title}
                    </h2>
                  )}
                  {description && <div className={cn("mt-1 text-sm", night ? "text-night-muted" : "text-ink-3")}>{description}</div>}
                </div>
                <button
                  onClick={onClose}
                  aria-label="Close"
                  className={cn(
                    "-mr-1 grid size-9 shrink-0 place-items-center rounded-full transition-colors",
                    night ? "bg-night-3 text-night-muted hover:text-night-text" : "bg-surface-2 text-ink-2 hover:text-ink",
                  )}
                >
                  <X className="size-4.5" />
                </button>
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 sm:px-6">{children}</div>
            {footer && (
              <div className={cn("border-t px-5 py-4 pb-safe sm:px-6", night ? "border-night-line" : "border-line")}>{footer}</div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
