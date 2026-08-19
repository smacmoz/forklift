import { useEffect, useReducer, useRef } from "react";
import type { SmartSwapEvent, SmartSwapEventSink } from "../analytics/events";
import { noopEventSink } from "../analytics/events";
import { buildSwapExplanation } from "./explanation";
import type { EligibilityCheck, RecommendationFetcher, SwapItem, SwapRecommendation } from "./types";

type DistributiveOmit<T, K extends keyof T> = T extends unknown ? Omit<T, K> : never;

export type SmartSwapStatus =
  | "idle"
  | "evaluating"
  | "ineligible"
  | "unavailable"
  | "error"
  | "shown"
  | "confirmed"
  | "declined"
  | "dismissed";

interface State {
  status: SmartSwapStatus;
  recommendation: SwapRecommendation | null;
  explanation: string | null;
  errorMessage: string | null;
  /** The item that should actually be in the customer's order. Only ever
   * changes away from the original on an explicit confirm(). */
  selectedItem: SwapItem;
}

type Action =
  | { type: "EVALUATING" }
  | { type: "INELIGIBLE" }
  | { type: "UNAVAILABLE" }
  | { type: "ERROR"; message: string }
  | { type: "SHOWN"; recommendation: SwapRecommendation; explanation: string }
  | { type: "CONFIRMED" }
  | { type: "DECLINED" }
  | { type: "DISMISSED" };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "EVALUATING":
      return { ...state, status: "evaluating" };
    case "INELIGIBLE":
      return { ...state, status: "ineligible" };
    case "UNAVAILABLE":
      return { ...state, status: "unavailable", recommendation: null, explanation: null };
    case "ERROR":
      return { ...state, status: "error", errorMessage: action.message };
    case "SHOWN":
      return {
        ...state,
        status: "shown",
        recommendation: action.recommendation,
        explanation: action.explanation,
      };
    case "CONFIRMED":
      return state.recommendation
        ? { ...state, status: "confirmed", selectedItem: state.recommendation.suggestedItem }
        : state;
    case "DECLINED":
      return { ...state, status: "declined" };
    case "DISMISSED":
      return { ...state, status: "dismissed" };
    default:
      return state;
  }
}

function initialState(originalItem: SwapItem): State {
  return {
    status: "idle",
    recommendation: null,
    explanation: null,
    errorMessage: null,
    selectedItem: originalItem,
  };
}

export interface UseSmartSwapRecommendationOptions {
  /** Whether the Smart Swaps experience is enabled at all (feature flag). */
  enabled: boolean;
  originalItem: SwapItem;
  checkEligibility: EligibilityCheck;
  fetchRecommendation: RecommendationFetcher;
  eventSink?: SmartSwapEventSink;
  /** Injectable for tests; defaults to crypto.randomUUID. */
  generateId?: () => string;
  /** Injectable for tests; defaults to the current time. */
  now?: () => string;
}

export interface UseSmartSwapRecommendationResult {
  status: SmartSwapStatus;
  recommendation: SwapRecommendation | null;
  explanation: string | null;
  errorMessage: string | null;
  /** The item that should be in the customer's order right now. */
  selectedItem: SwapItem;
  /** Explicitly approve the suggested swap. Only valid while a proposal is shown. */
  confirm: () => void;
  /** Explicitly reject the suggested swap and keep the original item. */
  decline: () => void;
  /** Close/abandon the proposal without an explicit decision; keeps the original item. */
  dismiss: () => void;
}

const defaultGenerateId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `swap-${Math.random().toString(36).slice(2)}`;

/**
 * Orchestrates a single Smart Swap recommendation lifecycle: eligibility
 * check, fetch, explicit confirmation, and launch-monitoring events. The
 * original selection is only ever replaced by an explicit confirm() call —
 * every other path (decline, dismiss, unavailable data, error) leaves
 * selectedItem pointing at the customer's original choice.
 */
export function useSmartSwapRecommendation(
  options: UseSmartSwapRecommendationOptions,
): UseSmartSwapRecommendationResult {
  const {
    enabled,
    originalItem,
    checkEligibility,
    fetchRecommendation,
    eventSink = noopEventSink,
    generateId = defaultGenerateId,
    now = () => new Date().toISOString(),
  } = options;

  const [state, dispatch] = useReducer(reducer, originalItem, initialState);
  const correlationIdRef = useRef<string>(generateId());

  function emit(event: DistributiveOmit<SmartSwapEvent, "originalItemId" | "timestamp">) {
    eventSink({
      ...event,
      originalItemId: originalItem.id,
      timestamp: now(),
    } as SmartSwapEvent);
  }

  useEffect(() => {
    let cancelled = false;
    correlationIdRef.current = generateId();
    const correlationId = correlationIdRef.current;

    if (!enabled) {
      return;
    }

    dispatch({ type: "EVALUATING" });

    async function run() {
      let eligible: boolean;
      try {
        eligible = await checkEligibility();
      } catch {
        eligible = false;
      }
      if (cancelled) return;

      emit({ name: "smart_swap_evaluated", recommendationId: correlationId, eligible });

      if (!eligible) {
        dispatch({ type: "INELIGIBLE" });
        return;
      }

      try {
        const recommendation = await fetchRecommendation(originalItem);
        if (cancelled) return;

        if (!recommendation) {
          emit({
            name: "smart_swap_unavailable",
            recommendationId: correlationId,
            reason: "no_recommendation",
          });
          dispatch({ type: "UNAVAILABLE" });
          return;
        }

        const explanation = buildSwapExplanation(
          recommendation.reasonCode,
          recommendation.originalItem,
          recommendation.suggestedItem,
        );

        if (!explanation) {
          emit({
            name: "smart_swap_unavailable",
            recommendationId: recommendation.recommendationId,
            reason: "data_unavailable",
          });
          dispatch({ type: "UNAVAILABLE" });
          return;
        }

        emit({
          name: "smart_swap_shown",
          recommendationId: recommendation.recommendationId,
          suggestedItemId: recommendation.suggestedItem.id,
          reasonCode: recommendation.reasonCode,
        });
        dispatch({ type: "SHOWN", recommendation, explanation });
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : "Unknown error";
        emit({ name: "smart_swap_error", recommendationId: correlationId, message });
        dispatch({ type: "ERROR", message });
      }
    }

    void run();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, originalItem.id]);

  function confirm() {
    if (state.status !== "shown" || !state.recommendation) return;
    emit({
      name: "smart_swap_confirmed",
      recommendationId: state.recommendation.recommendationId,
      suggestedItemId: state.recommendation.suggestedItem.id,
    });
    dispatch({ type: "CONFIRMED" });
  }

  function decline() {
    if (state.status !== "shown" || !state.recommendation) return;
    emit({
      name: "smart_swap_declined",
      recommendationId: state.recommendation.recommendationId,
      suggestedItemId: state.recommendation.suggestedItem.id,
    });
    dispatch({ type: "DECLINED" });
  }

  function dismiss() {
    if (state.status !== "shown" || !state.recommendation) return;
    emit({
      name: "smart_swap_dismissed",
      recommendationId: state.recommendation.recommendationId,
      suggestedItemId: state.recommendation.suggestedItem.id,
    });
    dispatch({ type: "DISMISSED" });
  }

  return {
    status: state.status,
    recommendation: state.recommendation,
    explanation: state.explanation,
    errorMessage: state.errorMessage,
    selectedItem: state.selectedItem,
    confirm,
    decline,
    dismiss,
  };
}
