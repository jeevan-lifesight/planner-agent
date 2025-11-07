import { NextRequest, NextResponse } from "next/server";
import { parseNaturalLanguage } from "@/server/nl";

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json();
    
    if (!text) {
      return NextResponse.json(
        { error: "Text is required" },
        { status: 400 }
      );
    }

    const result = await parseNaturalLanguage(text);
    
    return NextResponse.json(result);
  } catch (error) {
    console.error("Error in NL parse route:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
