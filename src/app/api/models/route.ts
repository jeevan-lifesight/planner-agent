import { NextResponse } from "next/server";
import { listModels } from "@/server/adapter";

export async function GET() {
  try {
    const models = await listModels();
    return NextResponse.json({ data: models });
  } catch (error) {
    return NextResponse.json({ error: "Failed to load models" }, { status: 500 });
  }
}


