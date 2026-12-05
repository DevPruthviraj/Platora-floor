import "server-only";
import type { DiningTable, MenuCategory, MenuItem, StaffMember } from "@/lib/types";

const rs = (rupees: number) => Math.round(rupees * 100);

export const SEED_CATEGORIES: MenuCategory[] = [
  { id: "cat_small", name: "Small Plates", blurb: "To share, or not" },
  { id: "cat_tandoor", name: "From the Tandoor", blurb: "Charred over live coal" },
  { id: "cat_bowls", name: "Bowls & Curries", blurb: "Slow-cooked, deeply spiced" },
  { id: "cat_breads", name: "Breads & Rice", blurb: "Fresh from the clay oven" },
  { id: "cat_coolers", name: "Coolers", blurb: "House-made, no shortcuts" },
  { id: "cat_desserts", name: "Desserts", blurb: "Finish on a high" },
];

const ART = {
  small: { from: "#fde7c4", to: "#f8c07a" },
  tandoor: { from: "#fbd1b5", to: "#e9825a" },
  bowls: { from: "#fde3b0", to: "#e7a43c" },
  breads: { from: "#f6ead3", to: "#d9b27c" },
  coolers: { from: "#d6efe6", to: "#7cc4aa" },
  desserts: { from: "#f9dfe6", to: "#e59bb0" },
};

const spiceAddons = {
  id: "ag_spice",
  name: "Make it your way",
  max: 2,
  options: [
    { id: "ad_extra_spicy", name: "Extra spicy", price: 0 },
    { id: "ad_less_oil", name: "Less oil", price: 0 },
    { id: "ad_jain", name: "Jain (no onion-garlic)", price: 0 },
  ],
};

export const SEED_MENU: MenuItem[] = [
  // Small plates
  {
    id: "itm_dahi_puri", categoryId: "cat_small", name: "Dahi Puri Chaat",
    description: "Crisp semolina shells, spiced potato, sweet yoghurt, tamarind and mint chutney.",
    price: rs(229), diet: "VEG", tags: ["BESTSELLER"], available: true, prepMins: 8,
    art: { icon: "cookie", ...ART.small },
  },
  {
    id: "itm_crispy_corn", categoryId: "cat_small", name: "Kurkuri Masala Corn",
    description: "Flash-fried sweet corn tossed with chaat masala, lime and curry leaves.",
    price: rs(249), diet: "VEG", tags: [], available: true, prepMins: 10,
    art: { icon: "leaf", ...ART.small },
  },
  {
    id: "itm_chilli_chicken", categoryId: "cat_small", name: "Pepper Chilli Chicken",
    description: "Wok-tossed chicken, crushed black pepper, spring onion, charred chillies.",
    price: rs(379), diet: "NON_VEG", tags: ["SPICY"], available: true, prepMins: 14,
    addonGroups: [spiceAddons],
    art: { icon: "flame", ...ART.small },
  },
  {
    id: "itm_prawn_koliwada", categoryId: "cat_small", name: "Prawn Koliwada",
    description: "Mumbai fishermen-style batter-fried prawns with a fiery red chutney.",
    price: rs(449), diet: "NON_VEG", tags: ["CHEF_SPECIAL"], available: true, prepMins: 15,
    art: { icon: "fish", ...ART.small },
  },
  {
    id: "itm_egg_bhurji_pav", categoryId: "cat_small", name: "Anda Bhurji Pav",
    description: "Masala scrambled eggs, butter-toasted pav, onion-tomato kachumber.",
    price: rs(219), diet: "EGG", tags: ["NEW"], available: true, prepMins: 9,
    art: { icon: "sandwich", ...ART.small },
  },

  // Tandoor
  {
    id: "itm_paneer_tikka", categoryId: "cat_tandoor", name: "Malai Paneer Tikka",
    description: "Cottage cheese marinated in cream, cardamom and white pepper, kissed by the coal.",
    price: rs(359), diet: "VEG", tags: ["BESTSELLER"], available: true, prepMins: 16,
    variants: [
      { id: "var_pt_half", name: "Half (4 pcs)", price: rs(359) },
      { id: "var_pt_full", name: "Full (8 pcs)", price: rs(589) },
    ],
    addonGroups: [
      {
        id: "ag_dips", name: "Add a dip", max: 2,
        options: [
          { id: "ad_mint", name: "Mint chutney", price: rs(30) },
          { id: "ad_garlic", name: "Garlic toum", price: rs(40) },
        ],
      },
    ],
    art: { icon: "flame", ...ART.tandoor },
  },
  {
    id: "itm_murgh_tikka", categoryId: "cat_tandoor", name: "Ember Murgh Tikka",
    description: "Our signature — hung-curd chicken, Kashmiri chilli and mustard oil, char-grilled.",
    price: rs(429), diet: "NON_VEG", tags: ["CHEF_SPECIAL", "BESTSELLER"], available: true, prepMins: 18,
    variants: [
      { id: "var_mt_half", name: "Half (4 pcs)", price: rs(429) },
      { id: "var_mt_full", name: "Full (8 pcs)", price: rs(699) },
    ],
    addonGroups: [spiceAddons],
    art: { icon: "drumstick", ...ART.tandoor },
  },
  {
    id: "itm_tandoori_broccoli", categoryId: "cat_tandoor", name: "Achari Broccoli",
    description: "Pickling-spice broccoli florets, smoked yoghurt, toasted almonds.",
    price: rs(329), diet: "VEG", tags: [], available: true, prepMins: 14,
    art: { icon: "leaf", ...ART.tandoor },
  },
  {
    id: "itm_seekh_kebab", categoryId: "cat_tandoor", name: "Mutton Seekh Kebab",
    description: "Hand-minced lamb, ginger, green chilli, skewered and grilled. Served with onion salad.",
    price: rs(499), diet: "NON_VEG", tags: ["SPICY"], available: false, prepMins: 20,
    art: { icon: "flame", ...ART.tandoor },
  },

  // Bowls & curries
  {
    id: "itm_butter_chicken", categoryId: "cat_bowls", name: "Old Delhi Butter Chicken",
    description: "Tandoori chicken in a velvety tomato-butter gravy, finished with kasuri methi.",
    price: rs(459), diet: "NON_VEG", tags: ["BESTSELLER"], available: true, prepMins: 15,
    variants: [
      { id: "var_bc_reg", name: "Regular", price: rs(459) },
      { id: "var_bc_lg", name: "Large (serves 2)", price: rs(749) },
    ],
    art: { icon: "soup", ...ART.bowls },
  },
  {
    id: "itm_dal_ember", categoryId: "cat_bowls", name: "Dal Ember",
    description: "Black lentils slow-cooked overnight on the tandoor's embers, white butter.",
    price: rs(329), diet: "VEG", tags: ["CHEF_SPECIAL"], available: true, prepMins: 10,
    art: { icon: "soup", ...ART.bowls },
  },
  {
    id: "itm_paneer_lababdar", categoryId: "cat_bowls", name: "Paneer Lababdar",
    description: "Paneer in a rich onion-tomato masala with cashew and fresh cream.",
    price: rs(389), diet: "VEG", tags: [], available: true, prepMins: 14,
    addonGroups: [spiceAddons],
    art: { icon: "soup", ...ART.bowls },
  },
  {
    id: "itm_garden_bowl", categoryId: "cat_bowls", name: "Garden Grain Bowl",
    description: "Red rice, roasted veg, sprouts, pickled onion, peanut-coconut dressing.",
    price: rs(349), diet: "VEG", tags: ["NEW"], available: true, prepMins: 10,
    addonGroups: [
      {
        id: "ag_protein", name: "Add protein", max: 1,
        options: [
          { id: "ad_tofu", name: "Grilled tofu", price: rs(80) },
          { id: "ad_chicken", name: "Grilled chicken", price: rs(120) },
          { id: "ad_egg", name: "Soft-boiled egg", price: rs(50) },
        ],
      },
    ],
    art: { icon: "salad", ...ART.bowls },
  },
  {
    id: "itm_goan_fish", categoryId: "cat_bowls", name: "Goan Fish Curry",
    description: "Kingfish in a tangy coconut-kokum curry. Pairs beautifully with steamed rice.",
    price: rs(489), diet: "NON_VEG", tags: ["SPICY"], available: true, prepMins: 16,
    art: { icon: "fish", ...ART.bowls },
  },

  // Breads & rice
  {
    id: "itm_garlic_naan", categoryId: "cat_breads", name: "Garlic Butter Naan",
    description: "Leavened bread, roasted garlic, coriander, brushed with butter.",
    price: rs(99), diet: "VEG", tags: ["BESTSELLER"], available: true, prepMins: 6,
    art: { icon: "wheat", ...ART.breads },
  },
  {
    id: "itm_laccha", categoryId: "cat_breads", name: "Laccha Paratha",
    description: "Flaky, layered whole-wheat paratha.",
    price: rs(89), diet: "VEG", tags: [], available: true, prepMins: 6,
    art: { icon: "wheat", ...ART.breads },
  },
  {
    id: "itm_jeera_rice", categoryId: "cat_breads", name: "Jeera Rice",
    description: "Aged basmati tempered with cumin and ghee.",
    price: rs(199), diet: "VEG", tags: [], available: true, prepMins: 8,
    art: { icon: "wheat", ...ART.breads },
  },
  {
    id: "itm_biryani", categoryId: "cat_breads", name: "Dum Chicken Biryani",
    description: "Sealed-pot biryani with saffron, fried onions and mint. Served with raita.",
    price: rs(479), diet: "NON_VEG", tags: ["BESTSELLER"], available: true, prepMins: 20,
    art: { icon: "wheat", ...ART.breads },
  },

  // Coolers
  {
    id: "itm_kokum", categoryId: "cat_coolers", name: "Kokum Soda",
    description: "Tart kokum, black salt, roasted cumin, topped with soda.",
    price: rs(149), diet: "VEG", tags: [], available: true, prepMins: 3,
    art: { icon: "cup", ...ART.coolers },
  },
  {
    id: "itm_mango_lassi", categoryId: "cat_coolers", name: "Alphonso Mango Lassi",
    description: "Thick, chilled, and made with real Alphonso pulp.",
    price: rs(189), diet: "VEG", tags: ["BESTSELLER"], available: true, prepMins: 4,
    art: { icon: "cup", ...ART.coolers },
  },
  {
    id: "itm_cold_coffee", categoryId: "cat_coolers", name: "Filter Cold Coffee",
    description: "South Indian decoction, milk, a hint of jaggery.",
    price: rs(179), diet: "VEG", tags: [], available: true, prepMins: 4,
    addonGroups: [
      {
        id: "ag_coffee", name: "Extras", max: 2,
        options: [
          { id: "ad_icecream", name: "Scoop of ice cream", price: rs(60) },
          { id: "ad_oat", name: "Oat milk", price: rs(50) },
        ],
      },
    ],
    art: { icon: "coffee", ...ART.coolers },
  },

  // Desserts
  {
    id: "itm_gulab_jamun", categoryId: "cat_desserts", name: "Warm Gulab Jamun",
    description: "Two jamuns, rose syrup, pistachio dust. Ask for a scoop of vanilla on the side.",
    price: rs(179), diet: "VEG", tags: [], available: true, prepMins: 5,
    art: { icon: "cake", ...ART.desserts },
  },
  {
    id: "itm_kulfi", categoryId: "cat_desserts", name: "Malai Kulfi Falooda",
    description: "Slow-reduced milk kulfi, falooda, basil seeds, rose.",
    price: rs(219), diet: "VEG", tags: ["CHEF_SPECIAL"], available: true, prepMins: 5,
    art: { icon: "icecream", ...ART.desserts },
  },
];

export const SEED_TABLES: DiningTable[] = [
  ...Array.from({ length: 8 }, (_, i) => ({
    id: `tbl_${i + 1}`,
    label: `T${i + 1}`,
    name: `Table ${i + 1}`,
    area: "Indoor",
    seats: i % 3 === 0 ? 6 : i % 2 === 0 ? 4 : 2,
  })),
  ...Array.from({ length: 4 }, (_, i) => ({
    id: `tbl_${i + 9}`,
    label: `P${i + 1}`,
    name: `Patio ${i + 1}`,
    area: "Patio",
    seats: 4,
  })),
];

/** Opaque, non-sequential QR tokens. In production these are random and revocable. */
export const SEED_QR_TOKENS: Record<string, string> = {
  tbl_1: "q7Hn2kLpX4",
  tbl_2: "mR8vT3wZq1",
  tbl_3: "cY5bN9dJs6",
  tbl_4: "pK2xW7hQe3",
  tbl_5: "zL4tF8gVn2",
  tbl_6: "hS6jD1rMu9",
  tbl_7: "wB3cK5yTa7",
  tbl_8: "nE9qG2vLx5",
  tbl_9: "tU1mP6zRb8",
  tbl_10: "fA7wH4sNc2",
  tbl_11: "jV2eX8kQd4",
  tbl_12: "rG5yL3nTw6",
};

export interface SeedStaff extends StaffMember {
  pin: string;
}

/** Demo staff accounts — PINs are hashed at boot; never stored in plain text in the store. */
export const SEED_STAFF: SeedStaff[] = [
  { id: "stf_ravi", code: "K101", name: "Ravi Kumar", role: "KITCHEN", pin: "1111" },
  { id: "stf_anita", code: "K102", name: "Anita Desai", role: "KITCHEN", pin: "1112" },
  { id: "stf_arjun", code: "W201", name: "Arjun Mehta", role: "WAITER", pin: "2222" },
  { id: "stf_sneha", code: "W202", name: "Sneha Patil", role: "WAITER", pin: "2223" },
  { id: "stf_kavya", code: "M301", name: "Kavya Rao", role: "MANAGER", pin: "3333" },
];
