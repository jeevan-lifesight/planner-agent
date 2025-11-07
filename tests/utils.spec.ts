import { describe, it, expect } from "vitest";
import { riskBands, channelKeyFor, fuzzyChoose } from "@/lib/utils";

describe("riskBands", () => {
  it("should return correct bands for aggressive profile", () => {
    const result = riskBands("aggressive");
    expect(result).toEqual({ low: 0.01, high: 4.99 });
  });

  it("should return correct bands for moderate profile", () => {
    const result = riskBands("moderate");
    expect(result).toEqual({ low: 0.50, high: 2.00 });
  });

  it("should return correct bands for conservative profile", () => {
    const result = riskBands("conservative");
    expect(result).toEqual({ low: 0.75, high: 1.50 });
  });

  it("should return null for manual profile", () => {
    const result = riskBands("manual");
    expect(result).toBeNull();
  });
});

describe("channelKeyFor", () => {
  const mockEnv = {
    NODE_ENV: "test" as const,
    CHANNEL_KEY_STRATEGY: "auto",
    CHANNEL_KEY_OVERRIDES_JSON: '{"Google":"Google_spend","Meta":"facebook_spend"}',
  };

  it("should use override when available", () => {
    const result = channelKeyFor("Google", mockEnv);
    expect(result).toBe("Google_spend");
  });

  it("should normalize field names in auto mode", () => {
    const result = channelKeyFor("Microsoft Ads", mockEnv);
    expect(result).toBe("microsoft_ads_spend");
  });

  it("should pass through in passthrough mode", () => {
    const passthroughEnv = { ...mockEnv, CHANNEL_KEY_STRATEGY: "passthrough" };
    const result = channelKeyFor("Microsoft Ads", passthroughEnv);
    expect(result).toBe("Microsoft Ads");
  });
});

describe("fuzzyChoose", () => {
  const candidates = ["Google", "Facebook", "Microsoft Ads", "TikTok"];

  it("should match exact names", () => {
    const result = fuzzyChoose(["Google", "Facebook"], candidates);
    expect(result.chosen).toEqual(["Google", "Facebook"]);
    expect(result.unknown).toEqual([]);
  });

  it("should match aliases", () => {
    const result = fuzzyChoose(["meta", "fb"], candidates);
    expect(result.chosen).toEqual(["Facebook"]);
    expect(result.unknown).toEqual([]);
  });

  it("should identify unknown channels", () => {
    const result = fuzzyChoose(["UnknownChannel"], candidates);
    expect(result.chosen).toEqual([]);
    expect(result.unknown).toEqual(["UnknownChannel"]);
  });
});
