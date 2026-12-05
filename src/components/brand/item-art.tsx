import {
  CakeSlice,
  Coffee,
  Cookie,
  CupSoda,
  Drumstick,
  Fish,
  Flame,
  IceCreamCone,
  Leaf,
  Pizza,
  Salad,
  Sandwich,
  Soup,
  Wheat,
  type LucideIcon,
} from "lucide-react";
import type { ArtIcon, ItemArt as Art } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS: Record<ArtIcon, LucideIcon> = {
  soup: Soup,
  salad: Salad,
  flame: Flame,
  pizza: Pizza,
  sandwich: Sandwich,
  wheat: Wheat,
  drumstick: Drumstick,
  fish: Fish,
  leaf: Leaf,
  coffee: Coffee,
  cup: CupSoda,
  cake: CakeSlice,
  icecream: IceCreamCone,
  cookie: Cookie,
};

/**
 * Designed placeholder artwork used until the restaurant uploads real dish photos
 * from Platora Studio. Swap for <Image> once `imageUrl` exists on menu items.
 */
export function ItemArt({ art, className, dimmed }: { art: Art; className?: string; dimmed?: boolean }) {
  const Icon = ICONS[art.icon] ?? Soup;
  return (
    <div
      className={cn("relative grid place-items-center overflow-hidden", dimmed && "grayscale", className)}
      style={{ background: `radial-gradient(120% 120% at 20% 10%, ${art.from} 0%, ${art.to} 100%)` }}
      aria-hidden
    >
      <div className="absolute -right-4 -bottom-6 size-24 rounded-full bg-white/25 blur-xl" />
      <div className="absolute -top-6 -left-6 size-20 rounded-full bg-white/30 blur-lg" />
      <Icon className="relative size-[38%] text-black/55 drop-shadow-sm" strokeWidth={1.6} />
    </div>
  );
}
