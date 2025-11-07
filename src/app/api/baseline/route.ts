import { NextRequest, NextResponse } from "next/server";
import { resolveBaseWindow, getModelLastMonthEnd } from "@/lib/dates";
import { ensureModel, getCurrentBudget } from "@/server/adapter";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { mmmRequestId: mmmId, modelId, basePeriod } = body ?? {};
    if (!basePeriod) {
      return NextResponse.json({ error: "Missing basePeriod" }, { status: 400 });
    }

    const { mmmRequestId } = await ensureModel(mmmId, modelId);
    const modelLastMonthEnd = getModelLastMonthEnd();
    const resolved = resolveBaseWindow(basePeriod, modelLastMonthEnd);

    const baseline = await getCurrentBudget({
      mmmRequestId,
      forecastTimePeriod: resolved.forecastTimePeriod,
      startDate: resolved.start,
      endDate: resolved.end,
    });

    return NextResponse.json({ data: baseline, resolved });
  } catch (error) {
    console.error("Error in baseline route:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}


