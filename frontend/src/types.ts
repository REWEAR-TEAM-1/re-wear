export const categories = [
  "TOPS",
  "BOTTOMS",
  "DRESSES",
  "OUTERWEAR",
  "ACCESSORIES",
] as const;

export const subcategories = {
  TOPS: ["HOODIE", "T_SHIRT", "SHIRT", "SWEATER"],
  BOTTOMS: ["PANTS", "JEANS", "SKIRT"],
  DRESSES: ["DRESS"],
  OUTERWEAR: ["JACKET", "COAT"],
  ACCESSORIES: ["SHOES", "BAG", "ACCESSORY"],
} as const satisfies Record<ListingCategory, readonly string[]>;

export const conditions = ["NEW", "LIKE_NEW", "GOOD", "REWORKABLE"] as const;
export const listingTypes = ["SALE", "REDESIGN"] as const;
export const audiences = ["WOMENS", "MENS", "UNISEX"] as const;

export type ListingCategory = (typeof categories)[number];
export type ListingSubcategory = (typeof subcategories)[ListingCategory][number];
export type ListingCondition = (typeof conditions)[number];
export type ListingType = (typeof listingTypes)[number];
export type ListingAudience = (typeof audiences)[number];

export interface Listing {
  id: number;
  title: string;
  description: string;
  sellerName: string;
  sellerUserId: number | null;
  category: ListingCategory;
  subcategory: ListingSubcategory | null;
  audience: ListingAudience | null;
  brand: string | null;
  color: string | null;
  size: string;
  condition: ListingCondition;
  price: number;
  type: ListingType;
  imageUrl: string | null;
  location: string;
  createdAt: string;
}

export interface ListingDraft {
  title: string;
  description: string;
  sellerName: string;
  category: ListingCategory;
  subcategory: ListingSubcategory | null;
  audience: ListingAudience;
  brand: string;
  color: string;
  size: string;
  condition: ListingCondition;
  price: number;
  type: ListingType;
  imageUrl: string;
  location: string;
}
