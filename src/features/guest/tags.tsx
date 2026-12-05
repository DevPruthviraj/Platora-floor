import { ChefHat, Flame, Sparkles, Star } from "lucide-react";
import type { ItemTag } from "@/lib/types";
import { cn } from "@/lib/utils";

const TAG_META: Record<ItemTag, { label: string; className: string; icon: typeof Star }> = {
  BESTSELLER: { label: "Bestseller", className: "bg-saffron-100 text-saffron-700", icon: Star },
  CHEF_SPECIAL: { label: "Chef's special", className: "bg-brand-soft text-brand-strong", icon: ChefHat },
  NEW: { label: "New", className: "bg-sky-100 text-sky-800", icon: Sparkles },
  SPICY: { label: "Spicy", className: "bg-rose-100 text-rose-700", icon: Flame },
};

export function TagChips({ tags }: { tags: ItemTag[] }) {
  return (
    <>
      {tags.map((t) => {
        const m = TAG_META[t];
        return (
          <span key={t} className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-bold", m.className)}>
            <m.icon className="size-3" /> {m.label}
          </span>
        );
      })}
    </>
  );
}

