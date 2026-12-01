import { categories, subcategories, type ListingCategory, type ListingSubcategory } from "./types";

export type PageRoute =
  | { kind: "home" }
  | { kind: "category"; category: ListingCategory; subcategory?: ListingSubcategory }
  | { kind: "messages"; conversationId?: number };

const categorySlugs: Record<ListingCategory, string> = {
  TOPS: "tops",
  BOTTOMS: "bottoms",
  DRESSES: "dresses",
  OUTERWEAR: "outerwear",
  ACCESSORIES: "accessories",
};

export function routeForPath(pathname: string): PageRoute {
  const segments = pathname.split("/").filter(Boolean);
  if (segments[0] === "messages") {
    const id = Number(segments[1]);
    return { kind: "messages", ...(Number.isInteger(id) && id > 0 ? { conversationId: id } : {}) };
  }
  if (segments[0] === "category" && segments[1]) {
    const slug = segments[1].toLowerCase();
    const category = categories.find((item) => categorySlugs[item] === slug);
    if (category) return { kind: "category", category };
    const subcategory = (Object.values(subcategories).flat() as ListingSubcategory[])
      .find((item) => item.toLowerCase().replaceAll("_", "-") === slug);
    if (subcategory) {
      const parent = categories.find((item) => (subcategories[item] as readonly string[]).includes(subcategory));
      if (parent) return { kind: "category", category: parent, subcategory };
    }
  }
  return { kind: "home" };
}

export function categoryPath(category: ListingCategory, subcategory?: ListingSubcategory): string {
  const slug = subcategory
    ? subcategory.toLowerCase().replaceAll("_", "-")
    : categorySlugs[category];
  return `/category/${slug}`;
}
