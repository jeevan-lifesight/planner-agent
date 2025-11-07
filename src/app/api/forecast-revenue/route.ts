import { NextRequest, NextResponse } from "next/server";
import { forecastRevenue } from "@/server/adapter";
import type { OptimiserRequest } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      solId,
      additiveModel,
      budgetOptimisationRequest,
      csvEndDate,
      hasCustomPacing,
      variableInfo,
    } = body;

    if (!budgetOptimisationRequest) {
      return NextResponse.json(
        { error: "budgetOptimisationRequest is required" },
        { status: 400 }
      );
    }

    if (!csvEndDate) {
      return NextResponse.json(
        { error: "csvEndDate is required" },
        { status: 400 }
      );
    }

    const result = await forecastRevenue({
      solId,
      additiveModel: additiveModel ?? false,
      budgetOptimisationRequest: budgetOptimisationRequest as OptimiserRequest & {
        channelFormat?: string;
        constraintType?: number;
      },
      csvEndDate,
      hasCustomPacing: hasCustomPacing ?? false,
      variableInfo: variableInfo ?? [],
    });

    return NextResponse.json({ data: result });
  } catch (error) {
    console.error("Error in forecast-revenue route:", error);
    return NextResponse.json(
      { error: "Failed to forecast revenue" },
      { status: 500 }
    );
  }
}

