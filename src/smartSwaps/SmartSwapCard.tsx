import { useState } from "react";
import { ConfirmationDialog } from "./ConfirmationDialog";
import type { SwapRecommendation } from "./types";

export interface SmartSwapCardProps {
  recommendation: SwapRecommendation;
  explanation: string;
  onConfirm: () => void;
  onDecline: () => void;
  onDismiss: () => void;
}

/**
 * Customer-facing Smart Swap proposal. Requesting the swap opens an
 * explicit confirmation step (ConfirmationDialog) rather than applying it
 * immediately; declining or dismissing the card never changes the order.
 */
export function SmartSwapCard({
  recommendation,
  explanation,
  onConfirm,
  onDecline,
  onDismiss,
}: SmartSwapCardProps) {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <ConfirmationDialog
        originalItem={recommendation.originalItem}
        suggestedItem={recommendation.suggestedItem}
        onCancel={() => setConfirming(false)}
        onConfirm={onConfirm}
      />
    );
  }

  return (
    <section aria-label="Smart Swap suggestion">
      <button type="button" aria-label="Dismiss suggestion" onClick={onDismiss}>
        ×
      </button>
      <p>{explanation}</p>
      <p>
        Swap <strong>{recommendation.originalItem.name}</strong> for{" "}
        <strong>{recommendation.suggestedItem.name}</strong>?
      </p>
      <button type="button" onClick={onDecline}>
        No thanks
      </button>
      <button type="button" onClick={() => setConfirming(true)}>
        Swap it
      </button>
    </section>
  );
}
