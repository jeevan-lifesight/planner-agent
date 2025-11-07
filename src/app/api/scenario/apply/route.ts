import { NextRequest, NextResponse } from "next/server";
import { validateOrClarify } from "@/lib/validation";
import { resolveBaseWindow, getModelLastMonthEnd } from "@/lib/dates";
import { riskBands, channelKeyFor, fuzzyChoose } from "@/lib/utils";
import {
  ensureModel,
  getInputChannels,
  getCurrentBudget,
  runBudgetOptimiser,
  getAqs,
  forecastBudgetPacing,
  forecastRevenue,
  listModels,
} from "@/server/adapter";
import type { OptimiserRequest, ScenarioIntent, ScenarioResult } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const intent: ScenarioIntent = await request.json();
    
    // Step 1: Validate intent
    const validation = await validateOrClarify(intent);
    if (validation.clarifications) {
      return NextResponse.json(
        { clarifications: validation.clarifications },
        { status: 400 }
      );
    }

    const runnableIntent = validation.runnableIntent!;
    
    // Step 2: Ensure model (accept modelId as mmmRequestId)
    const { mmmRequestId } = await ensureModel(runnableIntent.mmmRequestId, (intent as any).modelId);
    
    // Step 3: Determine model last month end
    const modelLastMonthEnd = getModelLastMonthEnd();
    
    // Step 4: Resolve window
    const resolvedWindow = resolveBaseWindow(runnableIntent.basePeriod!, modelLastMonthEnd);
    
    // Step 5: Fetch dynamic channels
    const fieldNames = await getInputChannels({ mmmRequestId, startDate: resolvedWindow.start, endDate: resolvedWindow.end });

    if (fieldNames.length === 0) {
      return NextResponse.json(
        { error: "No channels found for the specified time window. Please check the model and time period." },
        { status: 400 }
      );
    }

    // Handle channel selection
    let usedChannels = fieldNames;
    if (runnableIntent.enabledChannels && runnableIntent.enabledChannels.length > 0) {
      const { chosen, unknown } = fuzzyChoose(runnableIntent.enabledChannels, fieldNames);
      usedChannels = chosen;
      
      if (unknown.length > 0) {
        return NextResponse.json(
          { 
            clarifications: [{
              question: `Unknown channels: ${unknown.join(", ")}. Available: ${fieldNames.join(", ")}`,
              fieldPath: "enabledChannels",
              kind: "multiselect",
              options: fieldNames,
            }]
          },
          { status: 400 }
        );
      }
    }
    
    // Step 6: Get current budget (for deriving suggestions and baseline)
    const baseline = await getCurrentBudget({
      mmmRequestId,
      forecastTimePeriod: resolvedWindow.forecastTimePeriod,
      startDate: resolvedWindow.start,
      endDate: resolvedWindow.end,
    });
    
    // Step 7: (skip fetching default optimiser via GET to avoid 405s)
    const defaultOptimiser = undefined;
    
    // Step 8: Build channel constraints, incorporating AQS tightening
    // If a modelId is provided (from list models), fetch AQS to adjust ranges
    let aqsMap: Record<string, { low: number; high: number }> = {};
    if (runnableIntent.modelId) {
      const models = await listModels();
      const chosen = models.find(m => String(m.id) === String(runnableIntent.modelId));
      const aqs = await getAqs({ solId: chosen?.solId ?? runnableIntent.solId, modelId: runnableIntent.modelId });
      const spendAttrs = aqs?.channel_wise_attribute_info?.spend ?? [];
      spendAttrs.forEach(attr => {
        const excel = channelKeyFor(attr.attribute);
        // defaults for AQS tightening
        let low = 0.75, high = 1.5;
        if (attr.calibration === "YES" || attr.zero_attribute_contribution) {
          low = 0.95; high = 1.05;
        } else if (attr.high_spend_correlation) {
          low = 0.9; high = 1.1;
        }
        aqsMap[excel] = { low, high };
      });
    }

    const channelPearsonConstraintList = usedChannels.map(fieldName => {
      const excelColumnName = channelKeyFor(fieldName);
      let low = 1, high = 1;
      
      if (runnableIntent.riskProfile === "manual") {
        const manual = runnableIntent.manualChannelConstraints?.[fieldName];
        if (manual) {
          low = manual.low;
          high = manual.high;
        }
      } else {
        const bands = riskBands(runnableIntent.riskProfile!);
        if (bands) {
          low = bands.low;
          high = bands.high;
        }
        // Override with AQS tightening when available
        if (aqsMap[excelColumnName]) {
          low = Math.max(low, aqsMap[excelColumnName].low);
          high = Math.min(high, aqsMap[excelColumnName].high);
        }
      }
      
      return {
        excelColumnName,
        channelConstraintLow: low,
        channelConstraintHigh: high,
      };
    });
    
    // Step 9: Run optimiser
    const optimiserRequest: OptimiserRequest = {
      mmmRequestId,
      timePeriod: resolvedWindow.postTimePeriod,
      startDate: resolvedWindow.start,
      endDate: resolvedWindow.end,
      totalBudget: runnableIntent.totalBudget!,
      channelPearsonConstraintList,
      budgetOptimiserScenario: "max_response",
      channelFormat: "CURRENCY",
      constraintType: 1,
    };

    const scenario = await runBudgetOptimiser(optimiserRequest);

    // Step 10: Pacing forecast using same optimiser inputs (converted to percentage constraints for pacing API)
    const pacing = await forecastBudgetPacing({
      solId: runnableIntent.solId,
      additiveModel: false,
      optimiser: {
        ...optimiserRequest,
        channelFormat: "PERCENTAGE",
      },
      csvEndDate: resolvedWindow.end,
      hasCustomPacing: false,
    });

    // Step 11: Forecast revenue for the scenario
    let revenueForecast: unknown = undefined;
    try {
      revenueForecast = await forecastRevenue({
        solId: runnableIntent.solId,
        additiveModel: false,
        budgetOptimisationRequest: {
          ...optimiserRequest,
          channelFormat: "CURRENCY",
          constraintType: 2,
          inputDataStartDate: optimiserRequest.startDate,
          inputDataEndDate: optimiserRequest.endDate,
        },
        csvEndDate: resolvedWindow.end,
        hasCustomPacing: false,
        variableInfo: [],
      });
    } catch (error) {
      console.warn("Revenue forecast unavailable", error);
    }
    
    // Step 12: Return result
    const result: ScenarioResult = {
      resolved: {
        startDate: resolvedWindow.start,
        endDate: resolvedWindow.end,
        timePeriod: resolvedWindow.postTimePeriod,
      },
      channels: {
        available: fieldNames,
        used: usedChannels,
      },
      baseline,
      defaultOptimiser,
      scenario,
      pacing,
      revenueForecast: (revenueForecast as any)?.data ?? revenueForecast ?? null,
    };
    
    return NextResponse.json(result);
  } catch (error) {
    console.error("Error in scenario apply route:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
