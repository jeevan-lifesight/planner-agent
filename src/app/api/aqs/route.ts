import { NextRequest, NextResponse } from "next/server";
import { getAqs } from "@/server/adapter";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { modelId, solId } = body;

    if (!modelId) {
      return NextResponse.json(
        { error: "modelId is required" },
        { status: 400 }
      );
    }

    const aqs = await getAqs({ modelId, solId });

    if (!aqs) {
      return NextResponse.json(
        { error: "AQS data not found for this model" },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: aqs });
  } catch (error) {
    console.error("Error fetching AQS:", error);
    return NextResponse.json(
      { error: "Failed to fetch AQS" },
      { status: 500 }
    );
  }
}

