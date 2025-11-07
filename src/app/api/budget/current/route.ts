import { NextRequest, NextResponse } from "next/server";
import { getCurrentBudget } from "@/server/adapter";
import { resolveBaseWindow, getModelLastMonthEnd } from "@/lib/dates";
import { ensureModel } from "@/server/adapter";
import { extractCurrentBudget } from "@/lib/utils";

export async function POST(request: NextRequest) {
  try {
    const { mmmRequestId, basePeriod, modelId } = await request.json();
    
    if (!basePeriod) {
      return NextResponse.json(
        { error: "Base period is required to calculate current budget" },
        { status: 400 }
      );
    }
    
    // Ensure model
    const { mmmRequestId: resolvedMmmRequestId } = await ensureModel(mmmRequestId, modelId);
    
    // Determine model last month end
    const modelLastMonthEnd = getModelLastMonthEnd();
    
    // Resolve window
    const resolvedWindow = resolveBaseWindow(basePeriod, modelLastMonthEnd);
    
    // Get current budget
    const baseline = await getCurrentBudget({
      mmmRequestId: resolvedMmmRequestId,
      forecastTimePeriod: resolvedWindow.forecastTimePeriod,
      startDate: resolvedWindow.start,
      endDate: resolvedWindow.end,
    });
    
    // Extract total budget from baseline response using the utility function
    // This extracts from: data.dateRangeToResponseMap[dateRange].mmmBudgetOptimisationResponseList
    // Finds "All Platforms" entry which has currentBudgetData.spend
    const totalBudget = extractCurrentBudget(baseline);
    
    return NextResponse.json({ 
      currentBudget: totalBudget,
      timeWindow: resolvedWindow 
    });
  } catch (error) {
    console.error("Error fetching current budget:", error);
    return NextResponse.json(
      { error: "Failed to fetch current budget" },
      { status: 500 }
    );
  }
}

