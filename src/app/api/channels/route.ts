import { NextRequest, NextResponse } from "next/server";
import { ensureModel, getInputChannels } from "@/server/adapter";
import { resolveBaseWindow, getModelLastMonthEnd } from "@/lib/dates";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { mmmRequestId, modelId, basePeriod, startDate, endDate } = body;

    // If basePeriod is provided, resolve it
    let resolvedStartDate = startDate;
    let resolvedEndDate = endDate;

    if (basePeriod && !startDate && !endDate) {
      const { mmmRequestId: resolvedMmmRequestId } = await ensureModel(mmmRequestId, modelId);
      const modelLastMonthEnd = getModelLastMonthEnd();
      const resolvedWindow = resolveBaseWindow(basePeriod, modelLastMonthEnd);
      resolvedStartDate = resolvedWindow.start;
      resolvedEndDate = resolvedWindow.end;
    }

    if (!resolvedStartDate || !resolvedEndDate) {
      return NextResponse.json(
        { error: "Either basePeriod or both startDate and endDate are required" },
        { status: 400 }
      );
    }

    const { mmmRequestId: resolvedMmmRequestId } = await ensureModel(mmmRequestId, modelId);
    const channels = await getInputChannels({
      mmmRequestId: resolvedMmmRequestId,
      startDate: resolvedStartDate,
      endDate: resolvedEndDate,
    });

    return NextResponse.json({ data: channels });
  } catch (error) {
    console.error("Error fetching channels:", error);
    return NextResponse.json(
      { error: "Failed to fetch channels" },
      { status: 500 }
    );
  }
}

