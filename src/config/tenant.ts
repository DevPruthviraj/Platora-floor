import type { BrandProfile } from "@/lib/types";

/**
 * Demo tenant for Platora Floor.
 *
 * For now the restaurant identity is FIXED here. Every screen reads the brand through
 * the API (`/api/public/qr/resolve` → `brand`) and applies it with <BrandTheme>, so when
 * Platora Studio / Command ship, only the server-side source of this object changes —
 * no UI code needs to change to make name, logo and colours dynamic per restaurant.
 */
export const DEMO_TENANT: BrandProfile = {
  tenantId: "tnt_ember_leaf",
  branchId: "br_koregaon_park",
  name: "Ember & Leaf",
  shortName: "Ember & Leaf",
  tagline: "Wood-fire kitchen · Garden plates",
  logoUrl: "/tenants/ember-leaf/logo.svg",
  cuisine: "Modern Indian · Grills · Bowls",
  address: "Lane 6, Koregaon Park, Pune 411001",
  phone: "+91 20 4000 0000",
  gstin: "27AAAAA0000A1Z5",
  currency: "INR",
  colors: {
    brand: "#135241",
    brandStrong: "#0e362d",
    brandSoft: "#d5eae2",
    brandInk: "#ffffff",
    accent: "#f9a225",
    accentInk: "#3b1d06",
  },
  taxes: { cgstPct: 2.5, sgstPct: 2.5 },
  openingHours: "12:00 – 23:30",
};
