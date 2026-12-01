import { describe, expect, it } from "vitest";
import { categoryPath, routeForPath } from "./routes";
import { categories, subcategories } from "./types";

describe("category routes", () => {
  it("creates and resolves a route for every existing broad category", () => {
    for (const category of categories) {
      const path = categoryPath(category);
      expect(routeForPath(path)).toEqual({ kind: "category", category });
    }
  });

  it("creates and resolves product-specific pages for every garment type", () => {
    for (const category of categories) {
      for (const subcategory of subcategories[category]) {
        const path = categoryPath(category, subcategory);
        expect(routeForPath(path)).toEqual({ kind: "category", category, subcategory });
      }
    }
  });

  it("handles messages URLs and falls back safely for unknown routes", () => {
    expect(routeForPath("/messages/42")).toEqual({ kind: "messages", conversationId: 42 });
    expect(routeForPath("/messages")).toEqual({ kind: "messages" });
    expect(routeForPath("/category/not-a-category")).toEqual({ kind: "home" });
  });
});
