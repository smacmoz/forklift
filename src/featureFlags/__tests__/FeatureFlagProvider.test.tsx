import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FeatureFlagProvider, useFeatureFlag } from "../FeatureFlagProvider";

function Probe() {
  const enabled = useFeatureFlag("smart-swaps-web");
  return <span>{enabled ? "on" : "off"}</span>;
}

describe("FeatureFlagProvider", () => {
  it("defaults the Smart Swaps flag to off", () => {
    render(
      <FeatureFlagProvider>
        <Probe />
      </FeatureFlagProvider>,
    );
    expect(screen.getByText("off")).toBeInTheDocument();
  });

  it("lets a host enable the flag explicitly", () => {
    render(
      <FeatureFlagProvider flags={{ "smart-swaps-web": true }}>
        <Probe />
      </FeatureFlagProvider>,
    );
    expect(screen.getByText("on")).toBeInTheDocument();
  });
});
