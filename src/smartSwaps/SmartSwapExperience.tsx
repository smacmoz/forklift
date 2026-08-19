import { useEffect } from "react";
import { useFeatureFlag } from "../featureFlags/FeatureFlagProvider";
import type { SmartSwapEventSink } from "../analytics/events";
import { SmartSwapCard } from "./SmartSwapCard";
import { useSmartSwapRecommendation } from "./useSmartSwapRecommendation";
import type { EligibilityCheck, RecommendationFetcher, SwapItem } from "./types";

export interface SmartSwapExperienceProps {
  originalItem: SwapItem;
  checkEligibility: EligibilityCheck;
  fetchRecommendation: RecommendationFetcher;
  eventSink?: SmartSwapEventSink;
  /** Called whenever the item that should be in the customer's order changes. */
  onSelectionChange?: (item: SwapItem) => void;
}

/**
 * Customer-facing Smart Swaps entry point. Entirely gated behind the
 * `smart-swaps-web` feature flag: when the flag is off this renders
 * nothing and the recommendation pipeline never runs, so rollout is fully
 * controlled by flag configuration.
 */
export function SmartSwapExperience({
  originalItem,
  checkEligibility,
  fetchRecommendation,
  eventSink,
  onSelectionChange,
}: SmartSwapExperienceProps) {
  const enabled = useFeatureFlag("smart-swaps-web");

  const { status, recommendation, explanation, selectedItem, confirm, decline, dismiss } =
    useSmartSwapRecommendation({
      enabled,
      originalItem,
      checkEligibility,
      fetchRecommendation,
      eventSink,
    });

  useEffect(() => {
    onSelectionChange?.(selectedItem);
  }, [selectedItem, onSelectionChange]);

  if (!enabled || status !== "shown" || !recommendation || !explanation) {
    return null;
  }

  return (
    <SmartSwapCard
      recommendation={recommendation}
      explanation={explanation}
      onConfirm={confirm}
      onDecline={decline}
      onDismiss={dismiss}
    />
  );
}
