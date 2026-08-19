/**
 * Launch-monitoring event contract for the Smart Swaps experience.
 *
 * This is the release evidence referenced by the FE-12 monitoring and
 * rollback runbook: every state transition a customer can hit is
 * represented by exactly one event name below, so dashboards/alerts built
 * against this contract stay stable as the UI evolves.
 */
export type SmartSwapEventName =
  | "smart_swap_evaluated"
  | "smart_swap_shown"
  | "smart_swap_confirmed"
  | "smart_swap_declined"
  | "smart_swap_dismissed"
  | "smart_swap_unavailable"
  | "smart_swap_error";

export interface SmartSwapEventBase {
  /** Correlates all events for a single recommendation lifecycle. */
  recommendationId: string;
  /** The item originally selected by the customer, always present. */
  originalItemId: string;
  timestamp: string;
}

export interface SmartSwapEvaluatedEvent extends SmartSwapEventBase {
  name: "smart_swap_evaluated";
  eligible: boolean;
}

export interface SmartSwapShownEvent extends SmartSwapEventBase {
  name: "smart_swap_shown";
  suggestedItemId: string;
  reasonCode: string;
}

export interface SmartSwapConfirmedEvent extends SmartSwapEventBase {
  name: "smart_swap_confirmed";
  suggestedItemId: string;
}

export interface SmartSwapDeclinedEvent extends SmartSwapEventBase {
  name: "smart_swap_declined";
  suggestedItemId: string;
}

export interface SmartSwapDismissedEvent extends SmartSwapEventBase {
  name: "smart_swap_dismissed";
  suggestedItemId: string;
}

export interface SmartSwapUnavailableEvent extends SmartSwapEventBase {
  name: "smart_swap_unavailable";
  reason: "no_recommendation" | "data_unavailable";
}

export interface SmartSwapErrorEvent extends SmartSwapEventBase {
  name: "smart_swap_error";
  message: string;
}

export type SmartSwapEvent =
  | SmartSwapEvaluatedEvent
  | SmartSwapShownEvent
  | SmartSwapConfirmedEvent
  | SmartSwapDeclinedEvent
  | SmartSwapDismissedEvent
  | SmartSwapUnavailableEvent
  | SmartSwapErrorEvent;

export type SmartSwapEventSink = (event: SmartSwapEvent) => void;

/** Default sink used when no host analytics pipeline is wired up. No-op in production; tests/hosts should override it. */
export const noopEventSink: SmartSwapEventSink = () => {};
