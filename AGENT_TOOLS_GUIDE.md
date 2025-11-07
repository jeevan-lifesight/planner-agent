# Agent Tools System - Implementation Guide

## Summary

The agent has been converted from a rigid step-by-step flow to a flexible tool-based system where the agent can intelligently call APIs based on natural language context.

## Internal APIs Used

### Backend APIs (Planning API)
All these APIs are called through the adapter layer (`server/adapter.ts`):

1. **`GET /mmm/model`** - Lists all MMM models
   - Used by: `listModels()` function
   - Returns: Array of model objects with id, name, displayName, solId, additiveModel

2. **`GET /mmm/input`** - Gets available input channels
   - Used by: `getInputChannels()` function
   - Parameters: mmmRequestId, startDate, endDate
   - Returns: Array of channel field names

3. **`POST /mmm/budgetOptimiser-default`** - Gets default/current budget
   - Used by: `getCurrentBudget()` function
   - Parameters: mmmRequestId, timePeriod, startDate, endDate, etc.
   - Returns: Current budget allocation data

4. **`POST /mmm/budgetOptimiser`** - Runs budget optimization
   - Used by: `runBudgetOptimiser()` function
   - Parameters: mmmRequestId, totalBudget, channelConstraints, timePeriod, etc.
   - Returns: Optimized budget allocation

5. **`GET /mmm/model/attribute_quality_score`** - Gets AQS data
   - Used by: `getAqs()` function
   - Parameters: modelId, solId
   - Returns: Attribute quality score data for constraint tightening

6. **`POST /mmm/plan/forecast-budget-pacing/v2`** - Forecasts budget pacing
   - Used by: `forecastBudgetPacing()` function
   - Parameters: optimiser request, solId, csvEndDate, etc.
   - Returns: Pacing forecast data

7. **`POST /mmm/model/forecast-revenue`** - Forecasts revenue for a budget optimization scenario
   - Used by: `forecastRevenue()` function
   - Parameters: budgetOptimisationRequest, solId, csvEndDate, additiveModel, etc.
   - Returns: Daily revenue forecasts with baseline and forecasted data, including upper/lower bounds

### Frontend API Routes (Next.js)
These are the API routes that the agent tools call:

1. **`GET /api/models`** → Calls `listModels()` → Calls `GET /mmm/model`
2. **`POST /api/budget/current`** → Calls `getCurrentBudget()` → Calls `POST /mmm/budgetOptimiser-default`
3. **`POST /api/baseline`** → Calls `getCurrentBudget()` → Calls `POST /mmm/budgetOptimiser-default`
4. **`POST /api/channels`** → Calls `getInputChannels()` → Calls `GET /mmm/input`
5. **`POST /api/aqs`** → Calls `getAqs()` → Calls `GET /mmm/model/attribute_quality_score`
6. **`POST /api/forecast-revenue`** → Calls `forecastRevenue()` → Calls `POST /mmm/model/forecast-revenue`
7. **`POST /api/nl/parse`** → Uses pattern matching to parse natural language
8. **`POST /api/scenario/apply`** → Orchestrates multiple backend calls:
   - `getInputChannels()` → `GET /mmm/input`
   - `getCurrentBudget()` → `POST /mmm/budgetOptimiser-default`
   - `listModels()` → `GET /mmm/model` (for AQS)
   - `getAqs()` → `GET /mmm/model/attribute_quality_score`
   - `runBudgetOptimiser()` → `POST /mmm/budgetOptimiser`
   - `forecastBudgetPacing()` → `POST /mmm/plan/forecast-budget-pacing/v2`

## Available Agent Tools

The agent has access to 7 tools defined in `src/lib/agent-tools.ts`:

### 1. `list_models`
- **Purpose**: Lists all available MMM models
- **When to use**: User asks about models, wants to see available models, or needs to select a model
- **API**: `GET /api/models`
- **Backend**: `GET /mmm/model`

### 2. `get_current_budget`
- **Purpose**: Gets current budget for a model and time period
- **When to use**: User asks about current budget, existing budget, or wants to see spending
- **API**: `POST /api/budget/current`
- **Backend**: `POST /mmm/budgetOptimiser-default`

### 3. `get_baseline`
- **Purpose**: Gets baseline budget data with channel breakdowns
- **When to use**: Similar to get_current_budget but when more detailed data is needed
- **API**: `POST /api/baseline`
- **Backend**: `POST /mmm/budgetOptimiser-default`

### 4. `get_input_channels`
- **Purpose**: Gets list of available input channels
- **When to use**: User asks about available channels, wants to see channel names
- **API**: `POST /api/channels`
- **Backend**: `GET /mmm/input`

### 5. `get_attribute_quality_score`
- **Purpose**: Gets AQS data for constraint tightening
- **When to use**: When optimizing budgets to get better constraint recommendations
- **API**: `POST /api/aqs`
- **Backend**: `GET /mmm/model/attribute_quality_score`

### 6. `apply_scenario`
- **Purpose**: Applies complete scenario optimization (orchestrates multiple calls)
- **When to use**: User wants to create a scenario, optimize budget, or run optimization
- **API**: `POST /api/scenario/apply`
- **Backend**: Multiple (see above)

### 7. `parse_natural_language`
- **Purpose**: Parses natural language into structured intent
- **When to use**: When user input is unclear or needs interpretation
- **API**: `POST /api/nl/parse`
- **Backend**: Pattern matching (can be upgraded to LLM)

### 8. `forecast_revenue`
- **Purpose**: Forecasts revenue for a budget optimization scenario
- **When to use**: User asks about revenue forecasts, revenue predictions, or wants to see revenue projections. This tool is also invoked automatically after a scenario is created so results always include a revenue outlook.
- **API**: `POST /api/forecast-revenue`
- **Backend**: `POST /mmm/model/forecast-revenue`

## How Tools Are Determined

The `determineToolsFromContext()` function uses rule-based pattern matching to suggest which tools to call:

- **Model queries** → `list_models`
- **Budget queries** → `get_current_budget`
- **Channel queries** → `get_baseline` (includes channel info)
- **Optimization queries** → `parse_natural_language` + potentially `apply_scenario`
- **Unclear input** → `parse_natural_language`

This can be enhanced with an LLM to make more intelligent decisions.

## Usage Example

```typescript
import { determineToolsFromContext, executeTool, AGENT_TOOLS } from "@/lib/agent-tools";

// Determine which tools to use
const userInput = "What models are available?";
const suggestedTools = determineToolsFromContext(userInput);
// Returns: ["list_models"]

// Execute the tool
const result = await executeTool({
  name: "list_models",
  arguments: {}
});
// Returns: { success: true, data: [...] }
```

## Next Steps

To fully integrate this into the agent:

1. Update `PlannerAgentSlideout` to use tools instead of rigid flow
2. Use `determineToolsFromContext()` to suggest tools based on user input
3. Execute tools dynamically based on context
4. Optionally enhance with LLM for better tool selection

