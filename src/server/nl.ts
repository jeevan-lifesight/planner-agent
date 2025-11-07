import type { ScenarioIntent, Clarification, BasePeriodSpec } from "../lib/types";

interface OpenAIFunctionCall {
  name: string;
  arguments: string;
}

interface OpenAIResponse {
  choices: Array<{
    message: {
      function_call?: OpenAIFunctionCall;
    };
  }>;
}

export async function parseNaturalLanguage(text: string): Promise<{
  intent?: ScenarioIntent;
  clarifications?: Clarification[];
}> {
  try {
    // This is a simplified implementation - in production you'd use OpenAI API
    const response = await mockOpenAICall(text);
    
    if (response.choices?.[0]?.message?.function_call) {
      const functionCall = response.choices[0].message.function_call;
      const args = JSON.parse(functionCall.arguments);
      
      if (args.clarifications) {
        return { clarifications: args.clarifications };
      }
      
      return { intent: args };
    }
    
    return { clarifications: [{ question: "Could not parse request", fieldPath: "", kind: "text" }] };
  } catch (error) {
    console.error("Error parsing natural language:", error);
    return { clarifications: [{ question: "Error processing request", fieldPath: "", kind: "text" }] };
  }
}

// Mock OpenAI call for development
async function mockOpenAICall(text: string): Promise<OpenAIResponse> {
  // Enhanced pattern matching for better understanding
  const lowerText = text.toLowerCase();
  
  // Extract risk profile with more variations
  let riskProfile: string | undefined;
  if (lowerText.includes("aggressive") || lowerText.includes("high risk") || lowerText.includes("risky")) {
    riskProfile = "aggressive";
  } else if (lowerText.includes("moderate") || lowerText.includes("balanced") || lowerText.includes("medium")) {
    riskProfile = "moderate";
  } else if (lowerText.includes("conservative") || lowerText.includes("low risk") || lowerText.includes("safe")) {
    riskProfile = "conservative";
  } else if (lowerText.includes("manual") || lowerText.includes("custom")) {
    riskProfile = "manual";
  }
  
  // Enhanced budget extraction with more patterns
  let totalBudget: number | undefined;
  
  // Handle budget expressions like "current budget", "current + 10%", etc.
  if (lowerText.includes("current budget") || lowerText.includes("existing budget")) {
    // This will be handled by the validation layer with current budget context
    totalBudget = undefined; // Let validation handle with current budget context
  } else {
    // Extract explicit budget amounts
    const budgetPatterns = [
      /[€$£]?(\d+(?:,\d+)*(?:\.\d+)?)\s*k/i,  // 100k, €100k, etc.
      /[€$£]?(\d+(?:,\d+)*(?:\.\d+)?)\s*m/i,  // 1m, €1m, etc.
      /[€$£](\d+(?:,\d+)*(?:\.\d+)?)/,        // €100,000
      /(\d+(?:,\d+)*(?:\.\d+)?)\s*(?:thousand|k)/i,  // 100 thousand
      /(\d+(?:,\d+)*(?:\.\d+)?)\s*(?:million|m)/i,   // 1 million
    ];
    
    for (const pattern of budgetPatterns) {
      const match = text.match(pattern);
      if (match) {
        let amount = parseFloat(match[1].replace(/,/g, ""));
        
        // Apply multipliers
        if (match[0].toLowerCase().includes("k") || match[0].toLowerCase().includes("thousand")) {
          amount *= 1000;
        } else if (match[0].toLowerCase().includes("m") || match[0].toLowerCase().includes("million")) {
          amount *= 1000000;
        }
        
        totalBudget = amount;
        break;
      }
    }
  }
  
  // Enhanced period extraction with smart year determination
  let basePeriod: BasePeriodSpec | undefined;
  
  // Get current year for "same period last year" calculations
  const currentYear = new Date().getFullYear();
  const lastYear = currentYear - 1;
  
  // Check for "same period last year" first
  const isSamePeriodLastYear = lowerText.includes("same period last year") || 
                              lowerText.includes("same period last yr") ||
                              lowerText.includes("last year same period");
  
  if (isSamePeriodLastYear) {
    // Determine the period kind from context
    if (lowerText.includes("q1") || lowerText.includes("quarter 1") || lowerText.includes("first quarter")) {
      basePeriod = { kind: "quarter", anchor: "calendar", quarter: 1, year: lastYear };
    } else if (lowerText.includes("q2") || lowerText.includes("quarter 2") || lowerText.includes("second quarter")) {
      basePeriod = { kind: "quarter", anchor: "calendar", quarter: 2, year: lastYear };
    } else if (lowerText.includes("q3") || lowerText.includes("quarter 3") || lowerText.includes("third quarter")) {
      basePeriod = { kind: "quarter", anchor: "calendar", quarter: 3, year: lastYear };
    } else if (lowerText.includes("q4") || lowerText.includes("quarter 4") || lowerText.includes("fourth quarter")) {
      basePeriod = { kind: "quarter", anchor: "calendar", quarter: 4, year: lastYear };
    } else if (lowerText.includes("january") || lowerText.includes("jan")) {
      basePeriod = { kind: "month", anchor: "calendar", month: 1, year: lastYear };
    } else if (lowerText.includes("february") || lowerText.includes("feb")) {
      basePeriod = { kind: "month", anchor: "calendar", month: 2, year: lastYear };
    } else if (lowerText.includes("march") || lowerText.includes("mar")) {
      basePeriod = { kind: "month", anchor: "calendar", month: 3, year: lastYear };
    } else if (lowerText.includes("april") || lowerText.includes("apr")) {
      basePeriod = { kind: "month", anchor: "calendar", month: 4, year: lastYear };
    } else if (lowerText.includes("may")) {
      basePeriod = { kind: "month", anchor: "calendar", month: 5, year: lastYear };
    } else if (lowerText.includes("june") || lowerText.includes("jun")) {
      basePeriod = { kind: "month", anchor: "calendar", month: 6, year: lastYear };
    } else if (lowerText.includes("july") || lowerText.includes("jul")) {
      basePeriod = { kind: "month", anchor: "calendar", month: 7, year: lastYear };
    } else if (lowerText.includes("august") || lowerText.includes("aug")) {
      basePeriod = { kind: "month", anchor: "calendar", month: 8, year: lastYear };
    } else if (lowerText.includes("september") || lowerText.includes("sep")) {
      basePeriod = { kind: "month", anchor: "calendar", month: 9, year: lastYear };
    } else if (lowerText.includes("october") || lowerText.includes("oct")) {
      basePeriod = { kind: "month", anchor: "calendar", month: 10, year: lastYear };
    } else if (lowerText.includes("november") || lowerText.includes("nov")) {
      basePeriod = { kind: "month", anchor: "calendar", month: 11, year: lastYear };
    } else if (lowerText.includes("december") || lowerText.includes("dec")) {
      basePeriod = { kind: "month", anchor: "calendar", month: 12, year: lastYear };
    } else {
      // If no specific month/quarter mentioned, default to same_period_last_year anchor
      basePeriod = { kind: "month", anchor: "same_period_last_year" };
    }
  } else {
    // Regular period extraction (not same period last year)
    if (lowerText.includes("q1") || lowerText.includes("quarter 1") || lowerText.includes("first quarter")) {
      basePeriod = { kind: "quarter", anchor: "calendar", quarter: 1, year: currentYear };
    } else if (lowerText.includes("q2") || lowerText.includes("quarter 2") || lowerText.includes("second quarter")) {
      basePeriod = { kind: "quarter", anchor: "calendar", quarter: 2, year: currentYear };
    } else if (lowerText.includes("q3") || lowerText.includes("quarter 3") || lowerText.includes("third quarter")) {
      basePeriod = { kind: "quarter", anchor: "calendar", quarter: 3, year: currentYear };
    } else if (lowerText.includes("q4") || lowerText.includes("quarter 4") || lowerText.includes("fourth quarter")) {
      basePeriod = { kind: "quarter", anchor: "calendar", quarter: 4, year: currentYear };
    } else if (lowerText.includes("last month") || lowerText.includes("previous month")) {
      basePeriod = { kind: "month", anchor: "recent" };
    } else if (lowerText.includes("two months") || lowerText.includes("last two months")) {
      basePeriod = { kind: "two_months", anchor: "recent" };
    } else if (lowerText.includes("six months") || lowerText.includes("last six months")) {
      basePeriod = { kind: "six_months", anchor: "recent" };
    } else if (lowerText.includes("nine months") || lowerText.includes("last nine months")) {
      basePeriod = { kind: "nine_months", anchor: "recent" };
    } else if (lowerText.includes("twelve months") || lowerText.includes("last year") || lowerText.includes("yearly")) {
      basePeriod = { kind: "twelve_months", anchor: "recent" };
    } else if (lowerText.includes("month")) {
      basePeriod = { kind: "month", anchor: "recent" };
    }
  }
  
  // Enhanced channel extraction
  const channels: string[] = [];
  const channelPatterns = {
    google: ["google", "google ads", "google adwords"],
    facebook: ["facebook", "fb", "facebook ads", "meta"],
    meta: ["meta", "facebook", "instagram"],
    microsoft: ["microsoft", "bing", "microsoft ads"],
    twitter: ["twitter", "x", "twitter ads"],
    linkedin: ["linkedin", "linkedin ads"],
    youtube: ["youtube", "youtube ads"],
    tiktok: ["tiktok", "tiktok ads"],
    snapchat: ["snapchat", "snapchat ads"],
  };
  
  for (const [canonicalName, patterns] of Object.entries(channelPatterns)) {
    if (patterns.some(pattern => lowerText.includes(pattern))) {
      channels.push(canonicalName);
    }
  }
  
  // Check for unclear or ambiguous input
  const unclearIndicators = [
    "what", "how", "can you", "help", "explain", "show", "tell me",
    "i don't know", "not sure", "maybe", "perhaps"
  ];
  
  const hasUnclearInput = unclearIndicators.some(indicator => lowerText.includes(indicator));
  
  // Check for clarification responses (when user is responding to previous questions)
  const clarificationResponses = [
    "yes", "no", "sure", "ok", "okay", "fine", "good", "great",
    "i want", "i need", "i would like", "please use", "let's use"
  ];
  
  const isClarificationResponse = clarificationResponses.some(indicator => lowerText.includes(indicator));
  
  // If input is unclear or very minimal, ask for clarification
  if (hasUnclearInput || (text.trim().length < 10 && !isClarificationResponse)) {
    return {
      choices: [{
        message: {
          function_call: {
            name: "emit_intent",
            arguments: JSON.stringify({
              clarifications: [{
                question: "I'd be happy to help you create a scenario! Could you please provide more details about what you'd like to do? For example, you could specify the risk profile (aggressive, moderate, conservative), budget amount, time period, and any specific channels you want to focus on.",
                fieldPath: "general_help",
                kind: "text" as const,
              }],
            }),
          },
        },
      }],
    };
  }
  
  const intent: ScenarioIntent = {
    riskProfile: riskProfile as ScenarioIntent["riskProfile"],
    totalBudget,
    basePeriod,
    enabledChannels: channels.length > 0 ? channels : undefined,
  };
  
  // Generate more intelligent clarifications based on context
  const clarifications: Clarification[] = [];
  
  if (!intent.riskProfile) {
    clarifications.push({
      question: "What risk profile would you like to use for this scenario?",
      fieldPath: "riskProfile",
      kind: "select",
      options: ["aggressive", "moderate", "conservative", "manual"],
    });
  }
  
  // Only ask for budget if we have enough information to potentially fetch current budget
  if (!intent.totalBudget && intent.basePeriod && intent.basePeriod.kind && intent.basePeriod.anchor) {
    clarifications.push({
      question: "What budget would you like to use? You can choose from current budget options or enter a custom amount.",
      fieldPath: "totalBudget",
      kind: "budget_select", // New kind for budget selection with current context
    });
  } else if (!intent.totalBudget) {
    // If we don't have complete basePeriod yet, don't ask for budget
    // It will be asked once we have complete information
  }
  
  if (!intent.basePeriod) {
    clarifications.push({
      question: "What time period would you like to analyze?",
      fieldPath: "basePeriod",
      kind: "select",
      options: ["month", "two_months", "quarter", "six_months", "nine_months", "twelve_months"],
    });
  }
  
  if (clarifications.length > 0) {
    return {
      choices: [{
        message: {
          function_call: {
            name: "emit_intent",
            arguments: JSON.stringify({
              clarifications,
              partialIntent: intent, // Include partial intent for context
            }),
          },
        },
      }],
    };
  }
  
  return {
    choices: [{
      message: {
        function_call: {
          name: "emit_intent",
          arguments: JSON.stringify(intent),
        },
      },
    }],
  };
}
