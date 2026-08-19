import type { SwapItem, SwapReasonCode } from "./types";

/**
 * Customer-safe explanation templates, one per allowlisted reason code.
 * Copy is intentionally factual and limited to information the customer
 * can verify (price, stock, what other customers bought) — never a
 * prediction about the customer themselves.
 */
const EXPLANATION_TEMPLATES: Record<SwapReasonCode, (original: SwapItem, suggested: SwapItem) => string> = {
  LOWER_PRICE: (original, suggested) =>
    `${suggested.name} is currently cheaper than ${original.name}.`,
  IN_STOCK_ALTERNATIVE: (original, suggested) =>
    `${original.name} is out of stock. ${suggested.name} is available now.`,
  SIMILAR_ITEM_ON_SALE: (_original, suggested) =>
    `${suggested.name} is a similar item currently on sale.`,
  FREQUENTLY_BOUGHT_TOGETHER: (original, suggested) =>
    `Customers who bought ${original.name} often choose ${suggested.name} instead.`,
};

/**
 * Builds clear, customer-safe explanation copy for a recommendation.
 * Returns null when the reason code is not on the allowlist so callers can
 * treat it the same as no explanation being available — unsupported or
 * unrecognized inference must never reach the customer as free text.
 */
export function buildSwapExplanation(
  reasonCode: SwapReasonCode,
  original: SwapItem,
  suggested: SwapItem,
): string | null {
  const template = EXPLANATION_TEMPLATES[reasonCode];
  if (!template) {
    return null;
  }
  return template(original, suggested);
}

export function isSupportedReasonCode(value: string): value is SwapReasonCode {
  return value in EXPLANATION_TEMPLATES;
}
