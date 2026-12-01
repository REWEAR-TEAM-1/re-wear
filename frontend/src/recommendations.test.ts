import { describe, expect, it } from "vitest";
import {
  matchScore,
  productSimilarity,
  recommendForUser,
  recommendListings,
  similarProducts,
} from "./recommendations";
import type { Listing } from "./types";

const listing = (
  id: number,
  category: Listing["category"],
  size: string,
  overrides: Partial<Listing> = {},
): Listing => ({
  id,
  title: `Piece ${id}`,
  description: "",
  sellerName: "Seller",
  sellerUserId: null,
  category,
  subcategory: null,
  audience: "UNISEX",
  brand: null,
  color: null,
  size,
  condition: "GOOD",
  price: 18000,
  type: "SALE",
  imageUrl: null,
  location: "Seoul",
  createdAt: "",
  ...overrides,
});

describe("listing recommendations", () => {
  it("ranks listings matching both category and size ahead of partial matches", () => {
    const exact = listing(1, "TOPS", "M");
    const categoryOnly = listing(2, "TOPS", "S");
    const sizeOnly = listing(3, "DRESSES", "M");

    expect(recommendListings([categoryOnly, sizeOnly, exact], { category: "TOPS", size: "M" }))
      .toEqual([exact, sizeOnly, categoryOnly]);
  });

  it("treats a custom-sized redesign as a partial fit for the requested size", () => {
    const custom = listing(1, "OUTERWEAR", "Custom");

    expect(matchScore(custom, { category: "", size: "L" })).toBe(1);
    expect(recommendListings([custom], { category: "", size: "L" })).toEqual([custom]);
  });

  it("returns no suggestions when neither preference matches", () => {
    expect(recommendListings([listing(1, "TOPS", "S")], { category: "DRESSES", size: "M" }))
      .toEqual([]);
  });

  it("ranks similar products by subtype, audience, brand, color, and price, not randomness", () => {
    const viewed = listing(1, "TOPS", "M", {
      title: "Nike black fleece hoodie",
      description: "Soft cotton fleece, relaxed fit",
      subcategory: "HOODIE",
      audience: "MENS",
      brand: "Nike",
      color: "Black",
      price: 30000,
    });
    const close = listing(2, "TOPS", "L", {
      title: "Nike black pullover hoodie",
      description: "Cotton fleece hoodie in a relaxed fit",
      subcategory: "HOODIE",
      audience: "MENS",
      brand: "Nike",
      color: "Black",
      price: 32000,
    });
    const sameTypeDifferentBrand = listing(3, "TOPS", "M", {
      title: "Grey cotton hoodie",
      subcategory: "HOODIE",
      audience: "MENS",
      brand: "Uniqlo",
      color: "Grey",
      price: 18000,
    });
    const oppositeAudience = listing(4, "TOPS", "M", {
      title: "Nike black hoodie",
      subcategory: "HOODIE",
      audience: "WOMENS",
      brand: "Nike",
      color: "Black",
      price: 30000,
    });

    expect(productSimilarity(viewed, close)).toBeGreaterThan(productSimilarity(viewed, sameTypeDifferentBrand));
    expect(similarProducts(viewed, [oppositeAudience, sameTypeDifferentBrand, close]))
      .toEqual([close, sameTypeDifferentBrand]);
  });

  it("personalizes recommendations from viewed and saved products and excludes the history items", () => {
    const viewed = listing(1, "TOPS", "M", {
      title: "Nike black hoodie",
      subcategory: "HOODIE",
      audience: "MENS",
      brand: "Nike",
      color: "Black",
    });
    const saved = listing(2, "BOTTOMS", "32", {
      title: "Levi's blue jeans",
      subcategory: "JEANS",
      audience: "MENS",
      brand: "Levi's",
      color: "Blue",
    });
    const hoodie = listing(3, "TOPS", "L", {
      title: "Nike fleece hoodie",
      subcategory: "HOODIE",
      audience: "MENS",
      brand: "Nike",
      color: "Navy",
    });
    const jeans = listing(4, "BOTTOMS", "32", {
      title: "Levi's straight jeans",
      subcategory: "JEANS",
      audience: "MENS",
      brand: "Levi's",
      color: "Blue",
    });

    expect(recommendForUser([viewed, saved, hoodie, jeans], [1], [2]))
      .toEqual([jeans, hoodie]);
    expect(recommendForUser([viewed, saved, hoodie, jeans], [], []))
      .toEqual([]);
  });
});
