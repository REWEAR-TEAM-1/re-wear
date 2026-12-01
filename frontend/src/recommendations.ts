import type { Listing, ListingAudience, ListingCategory } from "./types";

export interface MatchPreferences {
  category: ListingCategory | "";
  size: string;
  audience?: ListingAudience | "";
}

const ignoredWords = new Set([
  "a", "an", "and", "for", "in", "of", "the", "to", "with", "your",
  "classic", "comfortable", "cotton", "gently", "good", "ready", "soft", "wear", "worn",
]);

function tokens(listing: Listing): Set<string> {
  return new Set(
    `${listing.title} ${listing.description} ${listing.brand ?? ""} ${listing.color ?? ""}`
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu)
      ?.filter((token) => token.length > 2 && !ignoredWords.has(token)) ?? [],
  );
}

function audienceSimilarity(left: Listing, right: Listing): number {
  if (!left.audience || !right.audience) return 0;
  if (left.audience === right.audience) return 2;
  if (left.audience === "UNISEX" || right.audience === "UNISEX") return 1;
  return Number.NEGATIVE_INFINITY;
}

export function productSimilarity(left: Listing, right: Listing): number {
  if (left.id === right.id) return 0;

  const audienceScore = audienceSimilarity(left, right);
  if (!Number.isFinite(audienceScore)) return 0;

  const leftTokens = tokens(left);
  const rightTokens = tokens(right);
  let sharedTokens = 0;
  for (const token of leftTokens) {
    if (rightTokens.has(token)) sharedTokens += 1;
  }
  const sharedBrand = Boolean(left.brand && right.brand && left.brand.toLowerCase() === right.brand.toLowerCase());
  const sharedColor = Boolean(left.color && right.color && left.color.toLowerCase() === right.color.toLowerCase());
  const sharedSubcategory = Boolean(left.subcategory && left.subcategory === right.subcategory);
  const relatedApparelCategory = left.category === right.category && left.category !== "ACCESSORIES";
  if (!sharedBrand && !sharedColor && !sharedSubcategory && sharedTokens === 0 && !relatedApparelCategory) {
    return 0;
  }

  let score = audienceScore;
  if (sharedSubcategory) score += 7;
  if (left.category === right.category) score += 3;
  if (sharedBrand) score += 5;
  if (sharedColor) score += 4;
  if (left.size.toLowerCase() === right.size.toLowerCase()) score += 1;
  if (left.condition === right.condition) score += 0.5;

  const high = Math.max(left.price, right.price);
  const priceDistance = high === 0 ? 0 : Math.abs(left.price - right.price) / high;
  if (priceDistance <= 0.15) score += 2;
  else if (priceDistance <= 0.35) score += 1;

  score += Math.min(sharedTokens, 4) * 0.75;
  return score;
}

export function matchScore(listing: Listing, preferences: MatchPreferences): number {
  let score = 0;
  if (preferences.category && listing.category === preferences.category) score += 2;
  if (preferences.size && listing.size.toLowerCase() === preferences.size.toLowerCase()) score += 2;
  if (preferences.size && listing.size.toLowerCase() === "custom") score += 1;
  if (preferences.audience && listing.audience === preferences.audience) score += 3;
  return score;
}

export function recommendListings(
  listings: Listing[],
  preferences: MatchPreferences,
): Listing[] {
  return [...listings]
    .map((listing) => ({ listing, score: matchScore(listing, preferences) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.listing.id - a.listing.id)
    .map(({ listing }) => listing);
}

export function similarProducts(
  product: Listing,
  listings: Listing[],
  limit = 4,
): Listing[] {
  return listings
    .map((listing) => ({ listing, score: productSimilarity(product, listing) }))
    .filter(({ score }) => score >= 3)
    .sort((a, b) => b.score - a.score || b.listing.id - a.listing.id)
    .slice(0, limit)
    .map(({ listing }) => listing);
}

export function recommendForUser(
  listings: Listing[],
  viewedIds: number[],
  savedIds: number[],
  limit = 8,
): Listing[] {
  const byId = new Map(listings.map((listing) => [listing.id, listing]));
  const signalIds = new Set([...viewedIds, ...savedIds]);
  const signals = [...signalIds]
    .map((id) => byId.get(id))
    .filter((listing): listing is Listing => listing !== undefined);
  if (signals.length === 0) return [];

  const saved = new Set(savedIds);
  return listings
    .filter((listing) => !signalIds.has(listing.id))
    .map((listing) => ({
      listing,
      score: signals.reduce(
        (total, signal) => total + productSimilarity(signal, listing) * (saved.has(signal.id) ? 2 : 1),
        0,
      ),
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.listing.id - a.listing.id)
    .slice(0, limit)
    .map(({ listing }) => listing);
}
