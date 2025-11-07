import type { BasePeriodSpec, ResolvedWindow } from "./types";

export function resolveBaseWindow(spec: BasePeriodSpec, modelLastMonthEnd: string): ResolvedWindow {
  const { kind, anchor, year, month, quarter, start, end } = spec;
  
  // Map PeriodKind to month count and API period strings
  const periodMapping: Record<string, { months: number; forecastTimePeriod: string; postTimePeriod: string }> = {
    month: { months: 1, forecastTimePeriod: "month", postTimePeriod: "month" },
    two_months: { months: 2, forecastTimePeriod: "two months", postTimePeriod: "two months" },
    quarter: { months: 3, forecastTimePeriod: "quarter", postTimePeriod: "quarter" },
    six_months: { months: 6, forecastTimePeriod: "six months", postTimePeriod: "six months" },
    nine_months: { months: 9, forecastTimePeriod: "nine months", postTimePeriod: "nine months" },
    twelve_months: { months: 12, forecastTimePeriod: "twelve months", postTimePeriod: "twelve months" },
    custom: { months: 0, forecastTimePeriod: "custom", postTimePeriod: "custom" },
  };

  const mapping = periodMapping[kind];
  if (!mapping) {
    throw new Error(`Invalid period kind: ${kind}`);
  }

  let windowStart: string;
  let windowEnd: string;

  if (anchor === "recent") {
    // Calculate last N full months ending at modelLastMonthEnd
    const endDate = new Date(modelLastMonthEnd);
    const startDate = new Date(endDate);
    startDate.setMonth(startDate.getMonth() - mapping.months + 1);
    startDate.setDate(1);
    endDate.setDate(1);
    endDate.setMonth(endDate.getMonth() + 1);
    endDate.setDate(0); // Last day of the month

    windowStart = startDate.toISOString().split('T')[0];
    windowEnd = endDate.toISOString().split('T')[0];
  } else if (anchor === "same_period_last_year") {
    // Shift recent window -12 months
    const endDate = new Date(modelLastMonthEnd);
    endDate.setFullYear(endDate.getFullYear() - 1);
    const startDate = new Date(endDate);
    startDate.setMonth(startDate.getMonth() - mapping.months + 1);
    startDate.setDate(1);
    endDate.setDate(1);
    endDate.setMonth(endDate.getMonth() + 1);
    endDate.setDate(0);

    windowStart = startDate.toISOString().split('T')[0];
    windowEnd = endDate.toISOString().split('T')[0];
  } else if (anchor === "calendar") {
    if (kind === "quarter" && quarter && year) {
      // Calculate quarter start/end
      const quarterStartMonth = (quarter - 1) * 3;
      const startDate = new Date(year, quarterStartMonth, 1);
      const endDate = new Date(year, quarterStartMonth + 3, 0);
      
      windowStart = startDate.toISOString().split('T')[0];
      windowEnd = endDate.toISOString().split('T')[0];
    } else if (month && year) {
      // Calculate month start/end
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);
      
      windowStart = startDate.toISOString().split('T')[0];
      windowEnd = endDate.toISOString().split('T')[0];
    } else {
      throw new Error("Calendar anchor requires year and quarter/month");
    }
  } else if (anchor === "custom") {
    if (!start || !end) {
      throw new Error("Custom anchor requires start and end dates");
    }
    windowStart = start;
    windowEnd = end;
  } else {
    throw new Error(`Invalid anchor: ${anchor}`);
  }

  return {
    start: windowStart,
    end: windowEnd,
    months: mapping.months,
    forecastTimePeriod: mapping.forecastTimePeriod,
    postTimePeriod: mapping.postTimePeriod,
  };
}

export function getModelLastMonthEnd(): string {
  // This would typically come from the API, but for now we'll use current date
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 0);
  return lastMonth.toISOString().split('T')[0];
}
