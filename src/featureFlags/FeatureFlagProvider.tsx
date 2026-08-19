import { createContext, useContext, useMemo, type ReactNode } from "react";

/**
 * Feature flags recognized by the web experience. Keep this list narrow —
 * one entry per gated experience, not per code branch.
 */
export type FeatureFlagKey = "smart-swaps-web";

export type FeatureFlags = Record<FeatureFlagKey, boolean>;

const DEFAULT_FLAGS: FeatureFlags = {
  "smart-swaps-web": false,
};

const FeatureFlagContext = createContext<FeatureFlags>(DEFAULT_FLAGS);

export interface FeatureFlagProviderProps {
  /** Flag values resolved by the host app (e.g. from a flag service, config, or experiment assignment). */
  flags?: Partial<FeatureFlags>;
  children: ReactNode;
}

/**
 * Supplies resolved feature flag values to the tree. The provider itself has
 * no opinion on where flags come from (LaunchDarkly, a config service, env
 * vars) — it only distributes already-resolved booleans so the rollout can
 * be controlled centrally by whoever configures this provider.
 */
export function FeatureFlagProvider({ flags, children }: FeatureFlagProviderProps) {
  const value = useMemo<FeatureFlags>(
    () => ({ ...DEFAULT_FLAGS, ...flags }),
    [flags],
  );

  return <FeatureFlagContext.Provider value={value}>{children}</FeatureFlagContext.Provider>;
}

export function useFeatureFlag(key: FeatureFlagKey): boolean {
  const flags = useContext(FeatureFlagContext);
  return flags[key] ?? false;
}
