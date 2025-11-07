# API Implementation Summary

## How the APIs Were Created

### 1. **Backend API Adapter Layer** (`server/adapter.ts`)
The adapter layer was created to:
- Centralize all backend API calls
- Handle authentication (API keys, workspace headers)
- Standardize error handling
- Normalize response formats (some APIs wrap data in `data.data`, others in `data`)

**Functions created:**
- `listModels()` → Calls `GET /mmm/model`
- `getInputChannels()` → Calls `GET /mmm/input`
- `getCurrentBudget()` → Calls `POST /mmm/budgetOptimiser-default`
- `runBudgetOptimiser()` → Calls `POST /mmm/budgetOptimiser`
- `getAqs()` → Calls `GET /mmm/model/attribute_quality_score`
- `forecastBudgetPacing()` → Calls `POST /mmm/plan/forecast-budget-pacing/v2`
- `forecastRevenue()` → Calls `POST /mmm/model/forecast-revenue`

### 2. **Frontend API Routes** (Next.js App Router)
Created Next.js API routes that:
- Accept HTTP requests from the frontend
- Validate input using Zod schemas
- Call adapter functions
- Handle errors gracefully
- Return standardized JSON responses

**Routes created:**
- `GET /api/models` → Lists models
- `POST /api/baseline` → Gets baseline budget
- `POST /api/budget/current` → Gets current budget
- `POST /api/channels` → Gets available channels (NEW)
- `POST /api/aqs` → Gets attribute quality score (NEW)
- `POST /api/forecast-revenue` → Forecasts revenue (NEW)
- `POST /api/nl/parse` → Parses natural language
- `POST /api/scenario/apply` → Orchestrates full scenario creation

### 3. **Natural Language Processing** (`server/nl.ts`)
Created a pattern-matching parser that:
- Extracts risk profiles, budgets, periods, channels from text
- Uses regex patterns and keyword matching
- Returns structured `ScenarioIntent` or `Clarification[]`
- Can be upgraded to use an LLM

### 4. **Validation Layer** (`lib/validation.ts`)
Created validation that:
- Validates `ScenarioIntent` using Zod schemas
- Fetches current budget when needed for context
- Returns clarifications for missing/invalid data

## Complete List of Internal Backend APIs

All these APIs are called through the adapter layer:

1. **`GET /mmm/model`**
   - Lists all MMM models
   - Query params: `isArchived=true`
   - Used by: `listModels()` → `GET /api/models`

2. **`GET /mmm/input`**
   - Gets available input channels for a model and time period
   - Query params: `mmmRequestId`, `startDate`, `endDate`
   - Used by: `getInputChannels()` → `POST /api/channels`

3. **`POST /mmm/budgetOptimiser-default`**
   - Gets default/current budget optimization
   - Body: mmmRequestId, timePeriod, startDate, endDate, etc.
   - Used by: `getCurrentBudget()` → `POST /api/budget/current` and `POST /api/baseline`

4. **`POST /mmm/budgetOptimiser`**
   - Runs budget optimization with constraints
   - Body: mmmRequestId, totalBudget, channelConstraints, timePeriod, etc.
   - Used by: `runBudgetOptimiser()` → `POST /api/scenario/apply`

5. **`GET /mmm/model/attribute_quality_score`**
   - Gets attribute quality score for a model
   - Query params: `solId`, `modelId`
   - Used by: `getAqs()` → `POST /api/aqs`

6. **`POST /mmm/plan/forecast-budget-pacing/v2`**
   - Forecasts budget pacing over time
   - Body: optimiser request, solId, csvEndDate, etc.
   - Used by: `forecastBudgetPacing()` → `POST /api/scenario/apply`

7. **`POST /mmm/model/forecast-revenue`**
   - Forecasts revenue for a budget optimization scenario
   - Body: budgetOptimisationRequest, solId, csvEndDate, additiveModel, etc.
   - Returns: Daily revenue forecasts with baseline and forecasted data, including upper/lower bounds
   - Used by: `forecastRevenue()` → `POST /api/forecast-revenue`

## Tool-Based Agent System

### What Changed

**Before:** The agent followed a rigid step-by-step flow:
1. Initial → Goal → Model → Period → Base Period → Budget → Constraints → Review → Complete

**After:** The agent can now intelligently call APIs as tools based on natural language:
- User asks "What models are available?" → Agent calls `list_models` tool
- User asks "What's my current budget?" → Agent calls `get_current_budget` tool
- User says "Optimize my budget for next quarter" → Agent calls `parse_natural_language` then `apply_scenario` tool

### Available Tools

All tools are defined in `src/lib/agent-tools.ts`:

1. **`list_models`** - Lists all available MMM models
2. **`get_current_budget`** - Gets current budget for a model and time period
3. **`get_baseline`** - Gets baseline budget with channel breakdowns
4. **`get_input_channels`** - Gets list of available input channels
5. **`get_attribute_quality_score`** - Gets AQS data for constraint tightening
6. **`apply_scenario`** - Applies complete scenario optimization
7. **`parse_natural_language`** - Parses natural language into structured intent
8. **`forecast_revenue`** - Forecasts revenue for a budget optimization scenario

### Tool Execution

Each tool:
- Has a clear description of when to use it
- Defines required/optional parameters
- Executes by calling the appropriate API endpoint
- Returns standardized results with success/error status

### Context-Aware Tool Selection

The `determineToolsFromContext()` function analyzes user input and suggests which tools to call:
- Pattern matching for keywords
- Context awareness (e.g., if model/period/budget are known, suggest `apply_scenario`)
- Can be enhanced with LLM for better intelligence

## Example Usage

```typescript
// User asks: "What models are available?"
const tools = determineToolsFromContext("What models are available?");
// Returns: ["list_models"]

const result = await executeTool({
  name: "list_models",
  arguments: {}
});
// Returns: { success: true, data: [model1, model2, ...] }

// Agent responds: "Here are the available models: [lists models]"
```

## Benefits of Tool-Based Approach

1. **Flexibility**: Agent can answer questions without going through full flow
2. **Intelligence**: Agent determines which APIs to call based on context
3. **Extensibility**: Easy to add new tools
4. **Maintainability**: Clear separation between tools and agent logic
5. **LLM-Ready**: Can be enhanced with LLM for better tool selection

## Next Steps for Full Integration

To fully integrate tools into the agent component:

1. Replace rigid step-based flow with tool-based flow
2. Use `determineToolsFromContext()` to suggest tools
3. Execute tools dynamically based on user input
4. Use tool results to inform responses
5. Optionally enhance with LLM for better tool selection

See `AGENT_TOOLS_GUIDE.md` for detailed implementation guide.

