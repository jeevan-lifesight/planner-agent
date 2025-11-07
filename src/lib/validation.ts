import { z } from "zod";
import type { ScenarioIntent, Clarification } from "./types";

const riskProfileSchema = z.enum(["aggressive", "moderate", "conservative", "manual"]);
const periodKindSchema = z.enum(["month", "two_months", "quarter", "six_months", "nine_months", "twelve_months", "custom"]);
const periodAnchorSchema = z.enum(["recent", "same_period_last_year", "calendar", "custom"]);

const basePeriodSpecSchema = z.object({
  kind: periodKindSchema,
  anchor: periodAnchorSchema,
  year: z.number().min(2000).max(2030).optional(),
  month: z.number().min(1).max(12).optional(),
  quarter: z.number().min(1).max(4).optional(),
  start: z.string().optional(),
  end: z.string().optional(),
});

const scenarioIntentSchema = z.object({
  mmmRequestId: z.string().optional(),
  riskProfile: riskProfileSchema.optional(),
  totalBudget: z.number().positive().optional(),
  basePeriod: basePeriodSpecSchema.optional(),
  enabledChannels: z.array(z.string()).optional(),
  manualChannelConstraints: z.record(z.string(), z.object({
    low: z.number().min(0),
    high: z.number().min(0),
  })).optional(),
});

export async function validateOrClarify(intent: ScenarioIntent): Promise<{ runnableIntent?: ScenarioIntent; clarifications?: Clarification[] }> {
  const clarifications: Clarification[] = [];

  // Only request MMM Request ID if not provided AND no default is configured
  const hasDefaultMmmId = Boolean(process.env.OPTIONAL_DEFAULT_MMM_REQUEST_ID);
  if (!intent.mmmRequestId && !hasDefaultMmmId) {
    clarifications.push({
      question: "What is the MMM Request ID?",
      fieldPath: "mmmRequestId",
      kind: "text",
    });
  }

  if (!intent.riskProfile) {
    clarifications.push({
      question: "What risk profile would you like to use?",
      fieldPath: "riskProfile",
      kind: "select",
      options: ["aggressive", "moderate", "conservative", "manual"],
    });
  }

  // Only ask for budget if we have enough information to fetch current budget context
  // This ensures we can provide meaningful budget options
  if (!intent.totalBudget) {
    // Check if we have enough information to fetch current budget
    const hasCompleteInfo = (intent.mmmRequestId || hasDefaultMmmId) && 
                           intent.basePeriod && 
                           intent.basePeriod.kind && 
                           intent.basePeriod.anchor;
    
    if (hasCompleteInfo) {
      // Try to get current budget context
      let currentBudget: number | undefined;
      
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/budget/current`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mmmRequestId: intent.mmmRequestId,
            basePeriod: intent.basePeriod,
            modelId: intent.modelId
          }),
        });
        
        if (response.ok) {
          const data = await response.json();
          currentBudget = data.currentBudget;
        }
      } catch (error) {
        console.warn('Could not fetch current budget for context:', error);
      }
      
      // If we have current budget, show budget_select with options
      if (currentBudget && currentBudget > 0) {
        clarifications.push({
          question: `What budget would you like to use? (Current budget: €${currentBudget.toLocaleString()})`,
          fieldPath: "totalBudget",
          kind: "budget_select",
          currentBudget,
        });
      } else {
        // Fallback to regular number input with common budget options
        clarifications.push({
          question: "What is the total budget for this scenario?",
          fieldPath: "totalBudget",
          kind: "number",
        });
      }
    }
    // If we don't have complete info yet, don't ask for budget yet
    // The budget question will be asked once we have all required information
  }

  if (!intent.basePeriod) {
    clarifications.push({
      question: "What base period would you like to use for your scenario?",
      fieldPath: "basePeriod.anchor",
      kind: "select",
      options: ["recent", "same_period_last_year", "calendar", "custom"],
    });
  } else {
    const { kind, anchor } = intent.basePeriod;
    
    // Ask for duration first if missing
    if (!kind) {
      clarifications.push({
        question: "What duration would you like to analyze?",
        fieldPath: "basePeriod.kind",
        kind: "select",
        options: ["month", "two_months", "quarter", "six_months", "nine_months", "twelve_months", "custom"],
      });
    }

    // Ask for anchor if missing
    if (!anchor) {
      clarifications.push({
        question: "What anchor point would you like to use for the time period?",
        fieldPath: "basePeriod.anchor",
        kind: "select",
        options: ["recent", "same_period_last_year", "calendar", "custom"],
      });
    }

    // Special handling for same_period_last_year anchor
    if (anchor === "same_period_last_year") {
      // If user said "same period last year" but didn't specify month/quarter, ask for it
      if (!kind) {
        clarifications.push({
          question: "What period would you like to analyze? (e.g., November, Q4, etc.)",
          fieldPath: "basePeriod.kind",
          kind: "select",
          options: ["month", "two_months", "quarter", "six_months", "nine_months", "twelve_months"],
        });
      }
      
      // If we have kind but no specific month/quarter, we might need to ask for it
      if (kind === "month" && !intent.basePeriod.month) {
        clarifications.push({
          question: "Which month would you like to analyze from last year?",
          fieldPath: "basePeriod.month",
          kind: "select",
          options: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"],
        });
      }
      
      if (kind === "quarter" && !intent.basePeriod.quarter) {
        clarifications.push({
          question: "Which quarter would you like to analyze from last year?",
          fieldPath: "basePeriod.quarter",
          kind: "select",
          options: ["1", "2", "3", "4"],
        });
      }
    }

    if (anchor === "calendar") {
      if (kind === "quarter" && !intent.basePeriod.quarter) {
        clarifications.push({
          question: "Which quarter would you like to analyze?",
          fieldPath: "basePeriod.quarter",
          kind: "select",
          options: ["1", "2", "3", "4"],
        });
      }
      if (!intent.basePeriod.year) {
        clarifications.push({
          question: "Which year would you like to analyze?",
          fieldPath: "basePeriod.year",
          kind: "number",
        });
      }
      
      // Validate year if provided
      if (intent.basePeriod.year && (intent.basePeriod.year < 2000 || intent.basePeriod.year > 2030)) {
        clarifications.push({
          question: `The year ${intent.basePeriod.year} seems invalid. Please provide a year between 2000 and 2030.`,
          fieldPath: "basePeriod.year",
          kind: "number",
        });
      }
    }

    if (anchor === "custom" && (!intent.basePeriod.start || !intent.basePeriod.end)) {
      clarifications.push({
        question: "Please specify start and end dates for your custom time period.",
        fieldPath: "basePeriod",
        kind: "daterange",
      });
    }
  }

  // Validate budget if provided
  if (intent.totalBudget !== undefined) {
    if (intent.totalBudget <= 0) {
      clarifications.push({
        question: `The budget amount €${intent.totalBudget} is not valid. Please provide a positive budget amount.`,
        fieldPath: "totalBudget",
        kind: "budget_select",
        currentBudget: clarifications.find(c => c.fieldPath === "totalBudget" && c.currentBudget)?.currentBudget,
      });
    } else if (intent.totalBudget > 10000000) { // 10M limit
      clarifications.push({
        question: `The budget amount €${intent.totalBudget.toLocaleString()} seems unusually high. Please confirm this is correct or provide a different amount.`,
        fieldPath: "totalBudget",
        kind: "budget_select",
        currentBudget: clarifications.find(c => c.fieldPath === "totalBudget" && c.currentBudget)?.currentBudget,
      });
    }
  }

  // Validate risk profile if provided
  if (intent.riskProfile && !["aggressive", "moderate", "conservative", "manual"].includes(intent.riskProfile)) {
    clarifications.push({
      question: `The risk profile "${intent.riskProfile}" is not valid. Please choose from: aggressive, moderate, conservative, or manual.`,
      fieldPath: "riskProfile",
      kind: "select",
      options: ["aggressive", "moderate", "conservative", "manual"],
    });
  }

  // Validate MMM Request ID if provided
  if (intent.mmmRequestId && (typeof intent.mmmRequestId !== 'string' || intent.mmmRequestId.trim().length === 0)) {
    clarifications.push({
      question: "The MMM Request ID appears to be invalid. Please provide a valid MMM Request ID.",
      fieldPath: "mmmRequestId",
      kind: "text",
    });
  }

  // Post-process intent to set correct year for same_period_last_year
  if (intent.basePeriod?.anchor === "same_period_last_year" && 
      (intent.basePeriod.kind === "month" || intent.basePeriod.kind === "quarter") &&
      (intent.basePeriod.month || intent.basePeriod.quarter)) {
    
    // Convert to calendar anchor with last year
    const lastYear = new Date().getFullYear() - 1;
    intent.basePeriod = {
      ...intent.basePeriod,
      anchor: "calendar",
      year: lastYear
    };
  }

  if (clarifications.length > 0) {
    return { clarifications };
  }

  return { runnableIntent: intent };
}

export { scenarioIntentSchema, basePeriodSpecSchema };
