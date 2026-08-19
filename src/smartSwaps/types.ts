/**
 * Reason codes a recommendation engine may return. This is the sole
 * allowlist consulted by the explanation copy builder — anything not on
 * this list is treated as unsupported and never rendered to a customer.
 * Deliberately excludes anything that would reveal customer-sensitive or
 * unsupported inference (e.g. loyalty tier, browsing history, predicted
 * budget).
 */
export type SwapReasonCode =
  | "LOWER_PRICE"
  | "IN_STOCK_ALTERNATIVE"
  | "SIMILAR_ITEM_ON_SALE"
  | "FREQUENTLY_BOUGHT_TOGETHER";

export interface SwapItem {
  id: string;
  name: string;
  price: number;
}

export interface SwapRecommendation {
  recommendationId: string;
  originalItem: SwapItem;
  suggestedItem: SwapItem;
  reasonCode: SwapReasonCode;
}

/** Resolves whether the current customer may see Smart Swap proposals at all. */
export type EligibilityCheck = () => Promise<boolean> | boolean;

/** Resolves a swap recommendation for the given original item, or null when none is available. */
export type RecommendationFetcher = (
  originalItem: SwapItem,
) => Promise<SwapRecommendation | null>;
