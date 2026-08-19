import type { SwapItem } from "./types";

export interface ConfirmationDialogProps {
  originalItem: SwapItem;
  suggestedItem: SwapItem;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Explicit confirmation step. This is the only path that can move a
 * customer's order from the original item to the suggested one — closing
 * or cancelling this dialog leaves the original selection untouched.
 */
export function ConfirmationDialog({
  originalItem,
  suggestedItem,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps) {
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="smart-swap-confirm-title">
      <h2 id="smart-swap-confirm-title">Confirm swap</h2>
      <p>
        Replace <strong>{originalItem.name}</strong> with <strong>{suggestedItem.name}</strong>?
      </p>
      <button type="button" onClick={onCancel}>
        Cancel
      </button>
      <button type="button" onClick={onConfirm}>
        Confirm swap
      </button>
    </div>
  );
}
