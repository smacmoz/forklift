import { describe, expect, it } from "vitest";
import { buildSwapExplanation, isSupportedReasonCode } from "../explanation";
import type { SwapItem } from "../types";

const original: SwapItem = { id: "a", name: "Original Item", price: 5 };
const suggested: SwapItem = { id: "b", name: "Suggested Item", price: 4 };

describe("buildSwapExplanation", () => {
  it("renders clear copy for every allowlisted reason code", () => {
    expect(buildSwapExplanation("LOWER_PRICE", original, suggested)).toContain(suggested.name);
    expect(buildSwapExplanation("IN_STOCK_ALTERNATIVE", original, suggested)).toContain(
      suggested.name,
    );
    expect(buildSwapExplanation("SIMILAR_ITEM_ON_SALE", original, suggested)).toContain(
      suggested.name,
    );
    expect(buildSwapExplanation("FREQUENTLY_BOUGHT_TOGETHER", original, suggested)).toContain(
      suggested.name,
    );
  });

  it("refuses to render copy for a reason code outside the allowlist", () => {
    // Simulates a backend sending an unsupported/sensitive inference code.
    const unsupported = "PREDICTED_BUDGET_TIER" as unknown as Parameters<
      typeof buildSwapExplanation
    >[0];
    expect(buildSwapExplanation(unsupported, original, suggested)).toBeNull();
  });

  it("only recognizes the documented allowlist", () => {
    expect(isSupportedReasonCode("LOWER_PRICE")).toBe(true);
    expect(isSupportedReasonCode("CUSTOMER_LOOKS_PRICE_SENSITIVE")).toBe(false);
  });
});
