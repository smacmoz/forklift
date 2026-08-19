import { useState } from "react";
import { FeatureFlagProvider } from "./featureFlags/FeatureFlagProvider";
import { SmartSwapExperience } from "./smartSwaps/SmartSwapExperience";
import type { RecommendationFetcher, SwapItem } from "./smartSwaps/types";
import type { SmartSwapEventSink } from "./analytics/events";

const originalItem: SwapItem = { id: "sku-123", name: "Store Brand Paper Towels", price: 4.99 };

const fetchRecommendation: RecommendationFetcher = async (item) => ({
  recommendationId: "rec-1",
  originalItem: item,
  suggestedItem: { id: "sku-456", name: "Store Brand Paper Towels (12-pack)", price: 3.99 },
  reasonCode: "LOWER_PRICE",
});

const logEvent: SmartSwapEventSink = (event) => {
  // eslint-disable-next-line no-console
  console.log("[smart-swaps]", event);
};

export default function App() {
  const [selected, setSelected] = useState<SwapItem>(originalItem);

  return (
    <FeatureFlagProvider flags={{ "smart-swaps-web": true }}>
      <main>
        <h1>Your order</h1>
        <p>{selected.name} — ${selected.price.toFixed(2)}</p>
        <SmartSwapExperience
          originalItem={originalItem}
          checkEligibility={() => true}
          fetchRecommendation={fetchRecommendation}
          eventSink={logEvent}
          onSelectionChange={setSelected}
        />
      </main>
    </FeatureFlagProvider>
  );
}
