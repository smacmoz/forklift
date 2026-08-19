import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FeatureFlagProvider } from "../../featureFlags/FeatureFlagProvider";
import { SmartSwapExperience } from "../SmartSwapExperience";
import type { SmartSwapEvent } from "../../analytics/events";
import type { RecommendationFetcher, SwapItem } from "../types";

const originalItem: SwapItem = { id: "orig-1", name: "Original Widget", price: 10 };
const suggestedItem: SwapItem = { id: "sugg-1", name: "Cheaper Widget", price: 8 };

const defaultFetchRecommendation: RecommendationFetcher = async (item) => ({
  recommendationId: "rec-1",
  originalItem: item,
  suggestedItem,
  reasonCode: "LOWER_PRICE",
});

function setup({
  enabled = true,
  eligible = true,
  fetchRecommendation = defaultFetchRecommendation,
  onSelectionChange = vi.fn(),
}: {
  enabled?: boolean;
  eligible?: boolean;
  fetchRecommendation?: RecommendationFetcher;
  onSelectionChange?: (item: SwapItem) => void;
} = {}) {
  const events: SmartSwapEvent[] = [];
  const utils = render(
    <FeatureFlagProvider flags={{ "smart-swaps-web": enabled }}>
      <SmartSwapExperience
        originalItem={originalItem}
        checkEligibility={() => eligible}
        fetchRecommendation={fetchRecommendation}
        eventSink={(event) => events.push(event)}
        onSelectionChange={onSelectionChange}
      />
    </FeatureFlagProvider>,
  );
  return { ...utils, events, onSelectionChange };
}

describe("SmartSwapExperience", () => {
  it("renders nothing and evaluates nothing when the feature flag is off", async () => {
    const { events } = setup({ enabled: false });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByLabelText("Smart Swap suggestion")).not.toBeInTheDocument();
    expect(events).toHaveLength(0);
  });

  it("shows no proposal to ineligible customers but still records evaluation", async () => {
    const { events, onSelectionChange } = setup({ eligible: false });

    await waitFor(() => {
      expect(events.some((e) => e.name === "smart_swap_evaluated")).toBe(true);
    });

    expect(screen.queryByLabelText("Smart Swap suggestion")).not.toBeInTheDocument();
    expect(events.find((e) => e.name === "smart_swap_evaluated")).toMatchObject({ eligible: false });
    expect(events.some((e) => e.name === "smart_swap_shown")).toBe(false);
    expect(onSelectionChange).toHaveBeenLastCalledWith(originalItem);
  });

  it("shows a clear explanation to an eligible customer and fires the shown event", async () => {
    const { events } = setup();

    expect(await screen.findByText(/Cheaper Widget is currently cheaper/i)).toBeInTheDocument();
    expect(events.map((e) => e.name)).toEqual(
      expect.arrayContaining(["smart_swap_evaluated", "smart_swap_shown"]),
    );
  });

  it("requires explicit confirmation before applying the swap", async () => {
    const user = userEvent.setup();
    const { events, onSelectionChange } = setup();

    await screen.findByLabelText("Smart Swap suggestion");
    await user.click(screen.getByRole("button", { name: "Swap it" }));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Confirm swap");
    // Not yet applied - only the confirmation prompt is showing.
    expect(events.some((e) => e.name === "smart_swap_confirmed")).toBe(false);
    expect(onSelectionChange).not.toHaveBeenCalledWith(suggestedItem);

    await user.click(screen.getByRole("button", { name: "Confirm swap" }));

    await waitFor(() => {
      expect(events.some((e) => e.name === "smart_swap_confirmed")).toBe(true);
    });
    expect(onSelectionChange).toHaveBeenLastCalledWith(suggestedItem);
  });

  it("retains the original selection when the customer declines", async () => {
    const user = userEvent.setup();
    const { events, onSelectionChange } = setup();

    await screen.findByLabelText("Smart Swap suggestion");
    await user.click(screen.getByRole("button", { name: "No thanks" }));

    await waitFor(() => {
      expect(events.some((e) => e.name === "smart_swap_declined")).toBe(true);
    });
    expect(onSelectionChange).toHaveBeenLastCalledWith(originalItem);
  });

  it("retains the original selection when the customer dismisses the proposal", async () => {
    const user = userEvent.setup();
    const { events, onSelectionChange } = setup();

    await screen.findByLabelText("Smart Swap suggestion");
    await user.click(screen.getByLabelText("Dismiss suggestion"));

    await waitFor(() => {
      expect(events.some((e) => e.name === "smart_swap_dismissed")).toBe(true);
    });
    expect(onSelectionChange).toHaveBeenLastCalledWith(originalItem);
  });

  it("retains the original selection and records unavailable when there is no recommendation", async () => {
    const { events, onSelectionChange } = setup({ fetchRecommendation: async () => null });

    await waitFor(() => {
      expect(events.some((e) => e.name === "smart_swap_unavailable")).toBe(true);
    });
    expect(screen.queryByLabelText("Smart Swap suggestion")).not.toBeInTheDocument();
    expect(onSelectionChange).toHaveBeenLastCalledWith(originalItem);
  });

  it("treats an unsupported reason code as unavailable rather than leaking unvetted copy", async () => {
    const { events } = setup({
      fetchRecommendation: async (item) => ({
        recommendationId: "rec-2",
        originalItem: item,
        suggestedItem,
        // Cast simulates a backend returning a code outside the allowlist.
        reasonCode: "PREDICTED_BUDGET_TIER" as never,
      }),
    });

    await waitFor(() => {
      expect(events.some((e) => e.name === "smart_swap_unavailable")).toBe(true);
    });
    expect(screen.queryByLabelText("Smart Swap suggestion")).not.toBeInTheDocument();
    expect(events.some((e) => e.name === "smart_swap_shown")).toBe(false);
  });

  it("retains the original selection and records an error when the recommendation fetch fails", async () => {
    const { events, onSelectionChange } = setup({
      fetchRecommendation: async () => {
        throw new Error("network down");
      },
    });

    await waitFor(() => {
      expect(events.some((e) => e.name === "smart_swap_error")).toBe(true);
    });
    expect(events.find((e) => e.name === "smart_swap_error")).toMatchObject({
      message: "network down",
    });
    expect(screen.queryByLabelText("Smart Swap suggestion")).not.toBeInTheDocument();
    expect(onSelectionChange).toHaveBeenLastCalledWith(originalItem);
  });
});
