export type RiskProfile = "aggressive" | "moderate" | "conservative" | "manual";

export type PeriodKind =
  | "month" | "two_months" | "quarter" | "six_months" | "nine_months" | "twelve_months" | "custom";

export type PeriodAnchor = "recent" | "same_period_last_year" | "calendar" | "custom";

export interface BasePeriodSpec {
  kind: PeriodKind;
  anchor: PeriodAnchor;
  year?: number;
  month?: number;      // 1..12
  quarter?: 1|2|3|4;
  start?: string;      // ISO (custom)
  end?: string;        // ISO (custom)
}

export interface ScenarioIntent {
  mmmRequestId?: string;
  modelId?: string; // selected from list models
  solId?: string;   // optional, for pacing if available
  riskProfile?: RiskProfile;
  totalBudget?: number;
  basePeriod?: BasePeriodSpec;
  enabledChannels?: string[]; // dynamic names (fieldName as shown in /mmm/input)
  manualChannelConstraints?: Record<string, { low:number; high:number }>; // key by fieldName
}

export interface Clarification {
  question: string;
  fieldPath: string;
  kind: "select" | "date" | "daterange" | "number" | "text" | "multiselect" | "budget_select";
  options?: string[];
  currentBudget?: number; // For budget_select type to show current budget context
}

export interface ResolvedWindow {
  start: string;
  end: string;
  months: number;
  forecastTimePeriod: string;
  postTimePeriod: string;
}

export interface ChannelConstraint {
  excelColumnName: string;
  channelConstraintLow: number;
  channelConstraintHigh: number;
}

export interface OptimiserRequest {
  mmmRequestId: string;
  timePeriod: string;
  startDate: string;
  endDate: string;
  totalBudget: number;
  channelPearsonConstraintList: ChannelConstraint[];
  budgetOptimiserScenario?: "max_response" | string;
  channelFormat?: "CURRENCY" | "PERCENTAGE" | string;
  constraintType?: number;
  inputDataStartDate?: string;
  inputDataEndDate?: string;
}

export interface RevenueForecastPoint {
  curr_ds: string;
  total: number;
  upperBound?: number;
  lowerBound?: number;
}

export interface RevenueForecastResult {
  baselineData?: RevenueForecastPoint[];
  forecastedData?: RevenueForecastPoint[];
  totalRevenue?: number;
}

export interface ScenarioResult {
  resolved: {
    startDate: string;
    endDate: string;
    timePeriod: string;
  };
  channels: {
    available: string[];
    used: string[];
  };
  baseline: unknown; // currentBudget response
  defaultOptimiser: unknown; // default optimiser response
  scenario: unknown; // optimiser response
  pacing?: unknown; // pacing forecast response
  revenueForecast?: RevenueForecastResult | null; // revenue forecast response
}

export interface InputChannel {
  fieldName: string;
  spend?: number;
  // Add other fields as needed based on actual API response
}

export interface MmmInputResponse {
  spends: InputChannel[];
  // Add other fields as needed
}

export interface ModelSummary {
  id: string | number;
  modelName: string;
  modelDisplayName?: string;
  solId?: string | null;
  additiveModel?: boolean;
  mmmRequestId?: string | number | null;
}

export interface AqsAttributeInfo {
  attribute: string;
  calibration: "YES" | "NO";
  high_spend_correlation?: boolean;
  zero_attribute_contribution?: boolean;
}

export interface AttributeQualityScoreResponse {
  channel_wise_attribute_info?: {
    spend?: AqsAttributeInfo[];
  };
}
