import axios from "axios";
import type {
  MmmInputResponse,
  OptimiserRequest,
  ModelSummary,
  AttributeQualityScoreResponse,
} from "../lib/types";

// Build base URL using the curl references (no versioning in paths)
const baseHost = (process.env.PLANNING_API_BASE ?? "").replace(/\/+$/g, "");
const composedBaseUrl = baseHost;

const defaultHeaders: Record<string, string> = {
  "Content-Type": "application/json",
  "x-moda-apikey": process.env.MODA_API_KEY ?? "",
  "x-moda-workspace": process.env.MODA_WORKSPACE ?? "cdp_global",
};

const api = axios.create({
  baseURL: composedBaseUrl,
  headers: defaultHeaders,
});

export async function ensureModel(mmmRequestId?: string, modelId?: string | number): Promise<{ mmmRequestId: string }> {
  // In LS APIs, model id is used as mmmRequestId across endpoints
  if (mmmRequestId) {
    return { mmmRequestId };
  }
  if (modelId) {
    return { mmmRequestId: String(modelId) };
  }
  const defaultId = process.env.OPTIONAL_DEFAULT_MMM_REQUEST_ID;
  if (!defaultId) {
    throw new Error("No MMM Request ID or modelId provided and no default configured");
  }
  return { mmmRequestId: defaultId };
}

export async function getInputChannels(params: {
  mmmRequestId: string;
  startDate: string;
  endDate: string;
}): Promise<string[]> {
  try {
    const response = await api.get<MmmInputResponse>("/mmm/input", {
      params: {
        mmmRequestId: params.mmmRequestId,
        startDate: params.startDate,
        endDate: params.endDate,
      },
    });

    // LS responses wrap the payload under data; support both shapes
    const payload: any = (response as any)?.data?.data ?? (response as any)?.data;
    const spends: any[] = Array.isArray(payload?.spends) ? payload.spends : [];
    const fieldNames = [...new Set(spends.map((s: any) => s.fieldName).filter(Boolean))];
    return fieldNames;
  } catch (error) {
    console.error("Error fetching input channels:", error);
    throw new Error("Failed to fetch input channels");
  }
}

export async function getCurrentBudget(params: {
  mmmRequestId: string;
  forecastTimePeriod: string;
  startDate: string;
  endDate: string;
}) {
  try {
    const response = await api.post("/mmm/budgetOptimiser-default", {
      additiveModel: false,
      budgetOptimiserScenario: "max_response",
      endDate: params.endDate,
      inputDataEndDate: params.endDate,
      inputDataStartDate: params.startDate,
      mmmRequestId: params.mmmRequestId,
      startDate: params.startDate,
      timePeriod: params.forecastTimePeriod,
      totalBudget: null,
    });
    return response.data;
  } catch (error) {
    if ((error as any)?.response) {
      const r = (error as any).response;
      console.error("CurrentBudget API error", r.status, r.config?.method?.toUpperCase(), r.config?.url, r.data);
    } else {
      console.error("Error fetching current budget:", error);
    }
    throw new Error("Failed to fetch current budget");
  }
}

export async function getBudgetOptimiserDefault() {
  try {
    const response = await api.get("/mmm/budgetOptimiser-default");
    return response.data;
  } catch (error) {
    if ((error as any)?.response) {
      const r = (error as any).response;
      console.error("BudgetOptimiser-default API error", r.status, r.config?.method?.toUpperCase(), r.config?.url, r.data);
    } else {
      console.error("Error fetching default optimiser:", error);
    }
    throw new Error("Failed to fetch default optimiser");
  }
}

export async function runBudgetOptimiser(body: OptimiserRequest) {
  try {
    const response = await api.post("/mmm/budgetOptimiser", {
      additiveModel: false,
      budgetOptimiserScenario: body.budgetOptimiserScenario ?? "max_response",
      channelFormat: body.channelFormat ?? "CURRENCY",
      channelPearsonConstraintList: body.channelPearsonConstraintList,
      constraintType: body.constraintType ?? 1,
      endDate: body.endDate,
      inputDataEndDate: body.inputDataEndDate,
      inputDataStartDate: body.inputDataStartDate,
      mmmRequestId: body.mmmRequestId,
      startDate: body.startDate,
      timePeriod: body.timePeriod,
      totalBudget: body.totalBudget,
    });
    return response.data;
  } catch (error) {
    if ((error as any)?.response) {
      const r = (error as any).response;
      console.error("BudgetOptimiser API error", r.status, r.config?.method?.toUpperCase(), r.config?.url, r.data);
    } else {
      console.error("Error running budget optimiser:", error);
    }
    throw new Error("Failed to run budget optimiser");
  }
}

export async function listModels(): Promise<ModelSummary[]> {
  try {
    // Use absolute URL for list models (no versioned path)
    const absoluteBase = (process.env.PLANNING_API_BASE ?? "").replace(/\/+$/g, "");
    const url = `${absoluteBase}/mmm/model`;
    const response = await axios.get(url, {
      headers: defaultHeaders,
      params: { isArchived: true },
    });
    const data = response.data?.data ?? [];
    return data.map((m: any) => ({
      id: m.id,
      modelName: m.modelName,
      modelDisplayName: m.modelDisplayName,
      solId: m.solId,
      additiveModel: m.additiveModel,
      mmmRequestId: m.mmmRequestId ?? m.id ?? m.modelId ?? null,
    }));
  } catch (error: any) {
    console.error("Error listing models:", error);
    if (error?.response?.status === 404) {
      return [];
    }
    throw new Error("Failed to list models");
  }
}

export async function getAqs(params: { solId?: string; modelId: string | number }) {
  try {
    const response = await api.get("/mmm/model/attribute_quality_score", {
      params: {
        solId: params.solId,
        modelId: params.modelId,
      },
    });
    return response.data?.data as AttributeQualityScoreResponse | undefined;
  } catch (error) {
    console.error("Error fetching AQS:", error);
    return undefined;
  }
}

export async function forecastBudgetPacing(params: {
  solId?: string;
  additiveModel: boolean;
  optimiser: OptimiserRequest & { channelFormat?: string; constraintType?: number };
  csvEndDate: string;
  hasCustomPacing?: boolean;
}) {
  try {
    const body = {
      additiveModel: params.additiveModel,
      budgetOptimisationRequest: {
        additiveModel: params.additiveModel,
        budgetOptimiserScenario: params.optimiser.budgetOptimiserScenario ?? "max_response",
        channelFormat: params.optimiser.channelFormat ?? "PERCENTAGE",
        channelPearsonConstraintList: params.optimiser.channelPearsonConstraintList,
        constraintType: params.optimiser.constraintType ?? 1,
        inputDataEndDate: params.optimiser.inputDataEndDate,
        inputDataStartDate: params.optimiser.inputDataStartDate,
        mmmRequestId: params.optimiser.mmmRequestId,
        timePeriod: params.optimiser.timePeriod,
        totalBudget: params.optimiser.totalBudget,
        endDate: params.optimiser.endDate,
        startDate: params.optimiser.startDate,
      },
      csvEndDate: params.csvEndDate,
      hasCustomPacing: params.hasCustomPacing ?? false,
      solId: params.solId,
    };
    const response = await api.post("/mmm/plan/forecast-budget-pacing/v2", body);
    return response.data;
  } catch (error) {
    console.error("Error forecasting budget pacing:", error);
    return undefined;
  }
}

export async function forecastRevenue(params: {
  solId?: string;
  additiveModel: boolean;
  budgetOptimisationRequest: OptimiserRequest & { channelFormat?: string; constraintType?: number };
  csvEndDate: string;
  hasCustomPacing?: boolean;
  variableInfo?: any[];
}) {
  try {
    const body = {
      additiveModel: params.additiveModel,
      budgetOptimisationRequest: {
        additiveModel: params.additiveModel,
        budgetOptimiserScenario: params.budgetOptimisationRequest.budgetOptimiserScenario ?? "max_response",
        channelFormat: params.budgetOptimisationRequest.channelFormat ?? "CURRENCY",
        channelPearsonConstraintList: params.budgetOptimisationRequest.channelPearsonConstraintList,
        constraintType: params.budgetOptimisationRequest.constraintType ?? 2,
        inputDataEndDate: params.budgetOptimisationRequest.inputDataEndDate,
        inputDataStartDate: params.budgetOptimisationRequest.inputDataStartDate,
        mmmRequestId: params.budgetOptimisationRequest.mmmRequestId,
        timePeriod: params.budgetOptimisationRequest.timePeriod,
        totalBudget: params.budgetOptimisationRequest.totalBudget,
        endDate: params.budgetOptimisationRequest.endDate,
        startDate: params.budgetOptimisationRequest.startDate,
      },
      csvEndDate: params.csvEndDate,
      hasCustomPacing: params.hasCustomPacing ?? false,
      solId: params.solId,
      variableInfo: params.variableInfo ?? [],
    };
    const response = await api.post("/mmm/model/forecast-revenue", body);
    return response.data;
  } catch (error) {
    if ((error as any)?.response) {
      const r = (error as any).response;
      console.error("ForecastRevenue API error", r.status, r.config?.method?.toUpperCase(), r.config?.url, r.data);
    } else {
      console.error("Error forecasting revenue:", error);
    }
    throw new Error("Failed to forecast revenue");
  }
}
