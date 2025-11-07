# API Architecture Documentation

## Overview

The application uses a layered API architecture with frontend Next.js API routes that orchestrate calls to internal backend APIs. The agent currently uses a step-by-step flow, but we're converting it to use a tool-based approach where the agent can intelligently call APIs based on natural language context.

## API Layer Structure

### Frontend API Routes (Next.js)
These are Next.js API routes that serve as a facade layer, handling validation, orchestration, and error handling:

1. **`GET /api/models`** - Lists all available MMM models
   - Calls: `GET /mmm/model` (backend)
   - Returns: Array of model summaries with id, name, displayName, solId

2. **`POST /api/baseline`** - Gets baseline/current budget for a time period
   - Calls: `POST /mmm/budgetOptimiser-default` (backend)
   - Parameters: mmmRequestId, modelId, basePeriod
   - Returns: Baseline budget data and resolved time window

3. **`POST /api/budget/current`** - Gets current budget (simplified version)
   - Calls: `POST /mmm/budgetOptimiser-default` (backend)
   - Parameters: mmmRequestId, basePeriod, modelId
   - Returns: Current budget total and time window

4. **`POST /api/nl/parse`** - Parses natural language into structured intent
   - Uses: Pattern matching and rule-based parsing (mockOpenAICall)
   - Returns: ScenarioIntent or Clarifications

5. **`POST /api/scenario/apply`** - Orchestrates full scenario creation
   - Calls multiple backend APIs in sequence:
     - `GET /mmm/input` - Get available channels
     - `POST /mmm/budgetOptimiser-default` - Get baseline
     - `GET /mmm/model` - List models (for AQS)
     - `GET /mmm/model/attribute_quality_score` - Get AQS data
     - `POST /mmm/budgetOptimiser` - Run optimization
     - `POST /mmm/plan/forecast-budget-pacing/v2` - Get pacing forecast
   - Returns: Complete scenario result with all data

### Internal Backend APIs (Planning API)
These are the actual backend APIs that the adapter calls:

1. **`GET /mmm/model`**
   - Lists all MMM models
   - Query params: `isArchived=true`
   - Returns: Model list with metadata

2. **`GET /mmm/input`**
   - Gets available input channels for a model and time period
   - Query params: `mmmRequestId`, `startDate`, `endDate`
   - Returns: Channel list with field names

3. **`POST /mmm/budgetOptimiser-default`**
   - Gets default/current budget optimization
   - Body: mmmRequestId, timePeriod, startDate, endDate, etc.
   - Returns: Current budget allocation

4. **`POST /mmm/budgetOptimiser`**
   - Runs budget optimization with constraints
   - Body: mmmRequestId, totalBudget, channelConstraints, timePeriod, etc.
   - Returns: Optimized budget allocation

5. **`GET /mmm/model/attribute_quality_score`**
   - Gets attribute quality score for a model
   - Query params: `solId`, `modelId`
   - Returns: AQS data for constraint tightening

6. **`POST /mmm/plan/forecast-budget-pacing/v2`**
   - Forecasts budget pacing over time
   - Body: optimiser request, solId, csvEndDate, etc.
   - Returns: Pacing forecast data

## How APIs Were Created

### 1. Adapter Layer (`server/adapter.ts`)
- Created a centralized axios instance with base URL and authentication headers
- Wrapped each backend API call in a function with proper error handling
- Handles response shape variations (some APIs wrap data in `data.data`, others in `data`)
- Functions: `listModels()`, `getInputChannels()`, `getCurrentBudget()`, `runBudgetOptimiser()`, `getAqs()`, `forecastBudgetPacing()`

### 2. Frontend API Routes
- Created Next.js API routes that:
  - Accept HTTP requests from frontend
  - Validate input using Zod schemas
  - Call adapter functions
  - Handle errors and return appropriate responses
  - Orchestrate multiple backend calls when needed

### 3. Natural Language Processing
- Created pattern-matching parser (`server/nl.ts`) that:
  - Extracts risk profiles, budgets, periods, channels from text
  - Returns structured ScenarioIntent or Clarifications
  - Currently uses rule-based matching (can be upgraded to LLM)

### 4. Validation Layer
- Created validation (`lib/validation.ts`) that:
  - Validates ScenarioIntent using Zod schemas
  - Fetches current budget when needed for context
  - Returns clarifications for missing/invalid data

## Current Agent Flow

The agent currently follows a rigid step-by-step flow:
1. Initial greeting
2. Goal selection (budget/KPI)
3. Model selection (fetches models)
4. Period selection
5. Base period anchor selection
6. Budget input
7. Constraint selection
8. Review and confirmation
9. Run optimization (calls `/api/scenario/apply`)

## Proposed Tool-Based Approach

Instead of the rigid flow, the agent will:
1. Parse user intent from natural language
2. Determine which APIs need to be called based on context
3. Call APIs as tools when needed
4. Use results to inform next steps or answer questions

This allows the agent to:
- Answer questions about models without going through full flow
- Check current budgets on demand
- List available channels when asked
- Be more conversational and flexible

