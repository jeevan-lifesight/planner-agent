/**
 * Agent Tools System
 * 
 * This file defines all available tools that the agent can use to interact with APIs.
 * The agent will determine which tools to call based on natural language context.
 */

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: {
    type: "object";
    properties: Record<string, {
      type: string;
      description: string;
      required?: boolean;
    }>;
    required?: string[];
  };
}

export interface ToolCall {
  name: string;
  arguments: Record<string, any>;
}

export interface ToolResult {
  success: boolean;
  data?: any;
  error?: string;
}

/**
 * All available tools for the agent
 */
export const AGENT_TOOLS: ToolDefinition[] = [
  {
    name: "list_models",
    description: "Lists all available MMM models. Use this when the user asks about models, wants to see available models, or needs to select a model.",
    parameters: {
      type: "object",
      properties: {},
      required: [],
    },
  },
  {
    name: "get_current_budget",
    description: "Gets the current budget for a specific model and time period. Use this when the user asks about current budget, existing budget, or wants to see what they're currently spending.",
    parameters: {
      type: "object",
      properties: {
        mmmRequestId: {
          type: "string",
          description: "The MMM Request ID (model ID)",
        },
        modelId: {
          type: "string",
          description: "Alternative way to specify the model ID",
        },
        basePeriod: {
          type: "object",
          description: "The time period to get budget for. Format: { kind: 'month'|'quarter'|'six_months', anchor: 'recent'|'same_period_last_year'|'custom', ... }",
        },
      },
      required: [],
    },
  },
  {
    name: "get_baseline",
    description: "Gets baseline budget data for a model and time period. Similar to get_current_budget but returns more detailed data including channel breakdowns.",
    parameters: {
      type: "object",
      properties: {
        mmmRequestId: {
          type: "string",
          description: "The MMM Request ID (model ID)",
        },
        modelId: {
          type: "string",
          description: "Alternative way to specify the model ID",
        },
        basePeriod: {
          type: "object",
          description: "The time period. Format: { kind: 'month'|'quarter'|'six_months', anchor: 'recent'|'same_period_last_year'|'custom', ... }",
        },
      },
      required: [],
    },
  },
  {
    name: "get_input_channels",
    description: "Gets the list of available input channels for a model and time period. Use this when the user asks about available channels, wants to see what channels they can use, or needs to know channel names.",
    parameters: {
      type: "object",
      properties: {
        mmmRequestId: {
          type: "string",
          description: "The MMM Request ID (model ID)",
        },
        modelId: {
          type: "string",
          description: "Alternative way to specify the model ID",
        },
        startDate: {
          type: "string",
          description: "Start date in YYYY-MM-DD format",
        },
        endDate: {
          type: "string",
          description: "End date in YYYY-MM-DD format",
        },
      },
      required: [],
    },
  },
  {
    name: "get_attribute_quality_score",
    description: "Gets the attribute quality score (AQS) for a model. This helps determine constraint tightening for channels. Use this when optimizing budgets to get better constraint recommendations.",
    parameters: {
      type: "object",
      properties: {
        modelId: {
          type: "string",
          description: "The model ID",
          required: true,
        },
        solId: {
          type: "string",
          description: "Optional solution ID",
        },
      },
      required: ["modelId"],
    },
  },
  {
    name: "apply_scenario",
    description: "Applies a complete scenario optimization. This is the main tool to use when the user wants to create a scenario, optimize their budget, or run an optimization. This tool orchestrates multiple API calls internally.",
    parameters: {
      type: "object",
      properties: {
        mmmRequestId: {
          type: "string",
          description: "The MMM Request ID (model ID)",
        },
        modelId: {
          type: "string",
          description: "Alternative way to specify the model ID",
        },
        solId: {
          type: "string",
          description: "Optional solution ID for pacing",
        },
        riskProfile: {
          type: "string",
          description: "Risk profile: 'aggressive', 'moderate', 'conservative', or 'manual'",
        },
        totalBudget: {
          type: "number",
          description: "Total budget amount",
        },
        basePeriod: {
          type: "object",
          description: "Time period specification",
        },
        enabledChannels: {
          type: "array",
          description: "Array of channel names to include (optional, defaults to all)",
        },
        manualChannelConstraints: {
          type: "object",
          description: "Manual constraints per channel (only if riskProfile is 'manual')",
        },
      },
      required: [],
    },
  },
  {
    name: "parse_natural_language",
    description: "Parses natural language input to extract structured intent. Use this to understand what the user wants when their request is unclear or needs interpretation.",
    parameters: {
      type: "object",
      properties: {
        text: {
          type: "string",
          description: "The natural language text to parse",
          required: true,
        },
      },
      required: ["text"],
    },
  },
  {
    name: "forecast_revenue",
    description: "Forecasts revenue for a given budget optimization scenario. Returns daily revenue forecasts with baseline and forecasted data, including upper and lower bounds. Use this when the user asks about revenue forecasts, revenue predictions, or wants to see revenue projections for a scenario.",
    parameters: {
      type: "object",
      properties: {
        solId: {
          type: "string",
          description: "Optional solution ID",
        },
        additiveModel: {
          type: "boolean",
          description: "Whether the model is additive (default: false)",
        },
        budgetOptimisationRequest: {
          type: "object",
          description: "The budget optimization request with mmmRequestId, totalBudget, channelConstraints, timePeriod, startDate, endDate, etc.",
        },
        csvEndDate: {
          type: "string",
          description: "End date for the forecast in YYYY-MM-DD format",
          required: true,
        },
        hasCustomPacing: {
          type: "boolean",
          description: "Whether custom pacing is used (default: false)",
        },
        variableInfo: {
          type: "array",
          description: "Optional variable information array",
        },
      },
      required: ["budgetOptimisationRequest", "csvEndDate"],
    },
  },
];

/**
 * Executes a tool call by calling the appropriate API
 */
export async function executeTool(toolCall: ToolCall): Promise<ToolResult> {
  try {
    switch (toolCall.name) {
      case "list_models": {
        const response = await fetch("/api/models");
        const data = await response.json();
        if (!response.ok) {
          return { success: false, error: data.error || "Failed to list models" };
        }
        return { success: true, data: data.data || [] };
      }

      case "get_current_budget": {
        const response = await fetch("/api/budget/current", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(toolCall.arguments),
        });
        const data = await response.json();
        if (!response.ok) {
          return { success: false, error: data.error || "Failed to get current budget" };
        }
        return { success: true, data };
      }

      case "get_baseline": {
        const response = await fetch("/api/baseline", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(toolCall.arguments),
        });
        const data = await response.json();
        if (!response.ok) {
          return { success: false, error: data.error || "Failed to get baseline" };
        }
        return { success: true, data };
      }

      case "get_input_channels": {
        const response = await fetch("/api/channels", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(toolCall.arguments),
        });
        const data = await response.json();
        if (!response.ok) {
          return { success: false, error: data.error || "Failed to get input channels" };
        }
        return { success: true, data: data.data || [] };
      }

      case "get_attribute_quality_score": {
        const response = await fetch("/api/aqs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(toolCall.arguments),
        });
        const data = await response.json();
        if (!response.ok) {
          return { success: false, error: data.error || "Failed to get AQS" };
        }
        return { success: true, data: data.data };
      }

      case "apply_scenario": {
        const response = await fetch("/api/scenario/apply", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(toolCall.arguments),
        });
        const data = await response.json();
        if (!response.ok) {
          if (data.clarifications) {
            return { success: false, error: "clarifications_needed", data: data.clarifications };
          }
          return { success: false, error: data.error || "Failed to apply scenario" };
        }
        return { success: true, data };
      }

      case "parse_natural_language": {
        const response = await fetch("/api/nl/parse", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(toolCall.arguments),
        });
        const data = await response.json();
        if (!response.ok) {
          return { success: false, error: data.error || "Failed to parse natural language" };
        }
        return { success: true, data };
      }

      case "forecast_revenue": {
        const response = await fetch("/api/forecast-revenue", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(toolCall.arguments),
        });
        const data = await response.json();
        if (!response.ok) {
          return { success: false, error: data.error || "Failed to forecast revenue" };
        }
        return { success: true, data: data.data };
      }

      default:
        return { success: false, error: `Unknown tool: ${toolCall.name}` };
    }
  } catch (error: any) {
    console.error(`Error executing tool ${toolCall.name}:`, error);
    return { success: false, error: error.message || "Unknown error" };
  }
}

/**
 * Determines which tools to call based on natural language input
 * This is a simple rule-based approach - can be enhanced with LLM
 */
export function determineToolsFromContext(userInput: string, currentContext?: any): string[] {
  const lowerInput = userInput.toLowerCase();
  const suggestedTools: string[] = [];

  // Check for model-related queries
  if (
    lowerInput.includes("model") ||
    lowerInput.includes("available models") ||
    lowerInput.includes("list models") ||
    lowerInput.includes("show models") ||
    lowerInput.includes("what models")
  ) {
    suggestedTools.push("list_models");
  }

  // Check for budget-related queries
  if (
    lowerInput.includes("current budget") ||
    lowerInput.includes("existing budget") ||
    lowerInput.includes("what am i spending") ||
    lowerInput.includes("how much am i spending") ||
    lowerInput.includes("baseline")
  ) {
    suggestedTools.push("get_current_budget");
  }

  // Check for channel-related queries
  if (
    lowerInput.includes("channel") ||
    lowerInput.includes("platform") ||
    lowerInput.includes("available channels") ||
    lowerInput.includes("what channels")
  ) {
    suggestedTools.push("get_baseline"); // Baseline includes channel info
  }

  // Check for revenue forecast queries
  if (
    lowerInput.includes("revenue forecast") ||
    lowerInput.includes("forecast revenue") ||
    lowerInput.includes("revenue prediction") ||
    lowerInput.includes("revenue projection") ||
    lowerInput.includes("predict revenue") ||
    lowerInput.includes("revenue forecast")
  ) {
    suggestedTools.push("forecast_revenue");
  }

  // Check for scenario/optimization requests
  if (
    lowerInput.includes("optimize") ||
    lowerInput.includes("scenario") ||
    lowerInput.includes("plan") ||
    lowerInput.includes("budget") ||
    lowerInput.includes("create") ||
    lowerInput.includes("run")
  ) {
    suggestedTools.push("parse_natural_language");
    // If we have enough info, also suggest apply_scenario
    if (currentContext?.hasModel && currentContext?.hasPeriod && currentContext?.hasBudget) {
      suggestedTools.push("apply_scenario");
    }
  }

  // If input is unclear, use parse_natural_language
  if (suggestedTools.length === 0 || lowerInput.length < 10) {
    suggestedTools.push("parse_natural_language");
  }

  return [...new Set(suggestedTools)]; // Remove duplicates
}

