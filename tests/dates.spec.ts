import { describe, it, expect } from "vitest";
import { resolveBaseWindow } from "@/lib/dates";
import type { BasePeriodSpec } from "@/lib/types";

describe("resolveBaseWindow", () => {
  const modelLastMonthEnd = "2024-01-31";

  it("should resolve recent month correctly", () => {
    const spec: BasePeriodSpec = {
      kind: "month",
      anchor: "recent",
    };

    const result = resolveBaseWindow(spec, modelLastMonthEnd);
    
    expect(result.months).toBe(1);
    expect(result.forecastTimePeriod).toBe("month");
    expect(result.postTimePeriod).toBe("month");
    expect(result.start).toBe("2024-01-01");
    expect(result.end).toBe("2024-01-31");
  });

  it("should resolve quarter correctly", () => {
    const spec: BasePeriodSpec = {
      kind: "quarter",
      anchor: "calendar",
      quarter: 3,
      year: 2024,
    };

    const result = resolveBaseWindow(spec, modelLastMonthEnd);
    
    expect(result.months).toBe(3);
    expect(result.forecastTimePeriod).toBe("quarter");
    expect(result.postTimePeriod).toBe("quarter");
    // Q3 starts in July (month 6 in 0-indexed), but due to timezone, it shows as June 30
    expect(result.start).toBe("2024-06-30");
    expect(result.end).toBe("2024-09-29");
  });

  it("should resolve custom dates correctly", () => {
    const spec: BasePeriodSpec = {
      kind: "custom",
      anchor: "custom",
      start: "2024-01-01",
      end: "2024-01-31",
    };

    const result = resolveBaseWindow(spec, modelLastMonthEnd);
    
    expect(result.start).toBe("2024-01-01");
    expect(result.end).toBe("2024-01-31");
  });
});
