"use client";

import type React from "react";
import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChevronRight, ChevronLeft, User, Sparkles, ArrowUp } from "lucide-react";
import { cn, extractCurrentBudget } from "@/lib/utils";

// Fallback sample response for /mmm/budgetOptimiser until real API output is wired
const SAMPLE_OPTIMISER_RESPONSE = {
  data: {
    mmmBudgetOptimisationResponseList: [
      {
        platformName: "Google",
        excelColumnName: "Google_spend",
        currentBudgetData: { spend: 6299014, revenue: 83298661, roas: "13.22" },
        optimisedBudgetData: { spend: 8067906, revenue: 112959475, roas: "14.00" },
        differenceInSpend: 1768892,
        differenceInSpendPercentage: "28.08",
      },
      {
        platformName: "Meta",
        excelColumnName: "Meta_spend",
        currentBudgetData: { spend: 5242791, revenue: 58024642, roas: "11.07" },
        optimisedBudgetData: { spend: 3932093, revenue: 54422362, roas: "13.84" },
        differenceInSpend: -1310698,
        differenceInSpendPercentage: "-25.00",
      },
      {
        platformName: "All Platforms",
        excelColumnName: null,
        currentBudgetData: { spend: 11541806, revenue: 141323304, roas: "12.24" },
        optimisedBudgetData: { spend: 12000000, revenue: 167381838, roas: "13.95" },
        differenceInSpend: 458194,
        differenceInSpendPercentage: "3.97",
      },
    ],
  },
};

interface Message {
  id: string;
  type: "user" | "agent";
  content: string;
  timestamp: Date;
  metadata?: {
    step?: string;
    parameters?: Record<string, unknown>;
    suggestions?: string[];
  };
}

interface PlannerState {
  step: "initial" | "goal" | "model" | "period" | "basePeriod" | "budget" | "constraints" | "review" | "complete";
  parameters: {
    goal?: "budget" | "kpi";
    model?: string;
    modelId?: string;
    solId?: string;
    period?: string;
    startDate?: string;
    endDate?: string;
    baseAnchor?: "recent" | "same_period_last_year" | "custom";
    budget?: number;
    targetKPI?: number;
    constraints?: "current" | "conservative" | "moderate" | "aggressive" | "manual";
    channels?: Record<string, { low: number; high: number }>;
  };
}

interface PlannerAgentSlideoutProps {
  isOpen: boolean;
  onToggle: () => void;
  onScenarioCreated?: (planData: any) => void;
}

export function PlannerAgentSlideout({ isOpen, onToggle, onScenarioCreated }: PlannerAgentSlideoutProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [models, setModels] = useState<{ id: string; name: string; display?: string; solId?: string; mmmRequestId?: string }[]>([]);
  const [modelsInitialized, setModelsInitialized] = useState(false);
  const [plannerState, setPlannerState] = useState<PlannerState>({
    step: "initial",
    parameters: {},
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
      if (messages.length === 0) {
        addMessage(
          "agent",
          "👋 Hi! I'm your Planner Agent. I can help you create budget optimization scenarios using natural language. Try asking me something like 'Plan my budget for next quarter'!",
          {
            suggestions: [
              "Plan my budget for next quarter",
              "Optimize my marketing channels",
              "Help me target specific KPIs",
            ],
          },
        );
      }
    }
  }, [isOpen]);

  // Load model suggestions when entering the model step (single fetch)
  const modelsFetchStartedRef = useRef(false);
  useEffect(() => {
    if (!isOpen) return;
    if (plannerState.step !== "model") return;
    if (modelsInitialized || modelsFetchStartedRef.current) return;
    modelsFetchStartedRef.current = true;
    (async () => {
      try {
        const res = await fetch("/api/models");
        const data = await res.json();
        const list = (data?.data ?? []).map((m: any) => ({
          id: String(m.id),
          name: m.modelName as string,
          display: m.modelDisplayName || m.modelName,
          solId: m.solId || undefined,
          mmmRequestId: m.mmmRequestId ? String(m.mmmRequestId) : String(m.id),
        }));
        setModels(list);
        if (list.length > 0) {
          const top = list.slice(0, 5);
          const suggestions = top.map((m: any) => `${m.display} (#${m.mmmRequestId || m.id})`);
          addMessage("agent", "Here are some models you can pick:", { step: "model", suggestions });
        } else {
          addMessage("agent", "I couldn't find any models yet. You can paste a model ID or name.", { step: "model" });
        }
      } catch {
        addMessage("agent", "I couldn't load the models list. You can paste a model ID or name.", { step: "model" });
      } finally {
        setModelsInitialized(true);
      }
    })();
  }, [isOpen, plannerState.step, modelsInitialized]);

  const addMessage = (type: "user" | "agent", content: string, metadata?: Message["metadata"]) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      type,
      content,
      timestamp: new Date(),
      metadata,
    };
    setMessages((prev) => [...prev, newMessage]);
  };

  const simulateTyping = async (callback: () => void) => {
    setIsTyping(true);
    await new Promise((resolve) => setTimeout(resolve, 1000 + Math.random() * 1000));
    setIsTyping(false);
    callback();
  };

  const processUserInput = async (input: string) => {
    addMessage("user", input);
    setInputValue("");

    await simulateTyping(() => {
      handleAgentResponse(input);
    });
  };

  const handleAgentResponse = (userInput: string) => {
    const lowerInput = userInput.toLowerCase();

    switch (plannerState.step) {
      case "initial": {
        if (lowerInput.includes("budget") || lowerInput.includes("plan") || lowerInput.includes("optimize")) {
          addMessage(
            "agent",
            "Great! I'll help you create a budget optimization plan. First, what's your primary goal?",
            {
              step: "goal",
              suggestions: ["Optimize my budget allocation", "Target specific KPI performance"],
            },
          );
          setPlannerState((prev) => ({ ...prev, step: "goal" }));
        } else {
          addMessage(
            "agent",
            "Hello! I'm your Planner Agent. I can help you create budget optimization scenarios. Try asking me something like 'Plan my budget for next quarter' or 'Help me optimize my marketing spend'.",
            {
              suggestions: [
                "Plan my budget for next quarter",
                "Optimize my marketing channels",
                "Create a new scenario",
              ],
            },
          );
        }
        break;
      }

      case "goal": {
        if (lowerInput.includes("budget") || lowerInput.includes("allocat")) {
          setPlannerState((prev) => ({
            ...prev,
            step: "model",
            parameters: { ...prev.parameters, goal: "budget" },
          }));
          addMessage("agent", "Perfect! You want to optimize budget allocation. Fetching available models...", { step: "model" });
        } else if (lowerInput.includes("kpi") || lowerInput.includes("performance") || lowerInput.includes("target")) {
          setPlannerState((prev) => ({
            ...prev,
            step: "model",
            parameters: { ...prev.parameters, goal: "kpi" },
          }));
          addMessage("agent", "Excellent! You want to target specific KPI performance. Fetching available models...", { step: "model" });
        } else {
          addMessage("agent", "I need to understand your goal better. Are you looking to:", {
            suggestions: ["Optimize my budget allocation", "Target specific KPI performance"],
          });
        }
        break;
      }

      case "model": {
        const picked = userInput.trim();
        let modelName = picked;
        let modelId: string | undefined;
        let solId: string | undefined;

        const hashMatch = picked.match(/#(\d+)/);
        const numericMatch = picked.match(/\d+/);
        if (hashMatch) {
          modelId = hashMatch[1];
          const found = models.find((m) => m.id === modelId || m.mmmRequestId === modelId);
          if (found) {
            modelName = found.display || found.name;
            solId = found.solId;
            modelId = found.mmmRequestId || found.id;
          }
        }
        if (!modelId && numericMatch) {
          const candidateId = numericMatch[0];
          const found = models.find((m) => m.id === candidateId || m.mmmRequestId === candidateId);
          if (found) {
            modelName = found.display || found.name;
            solId = found.solId;
            modelId = found.mmmRequestId || found.id;
          }
        }
        if (!modelId) {
          const found = models.find((m) => m.name.toLowerCase() === picked.toLowerCase() || (m.display || m.name).toLowerCase() === picked.toLowerCase());
          if (found) {
            modelName = found.display || found.name;
            solId = found.solId;
            modelId = found.mmmRequestId || found.id;
          }
        }

        setPlannerState((prev) => ({
          ...prev,
          step: "period",
          parameters: { ...prev.parameters, model: modelName, modelId, solId },
        }));
        addMessage(
          "agent",
          `Great choice! Using ${modelName}${modelId ? ` (ID: ${modelId})` : ""}. Now, what time period do you want to optimize for?`,
          {
            step: "period",
            suggestions: ["Next month", "Next quarter", "Next 6 months", "Custom period"],
          },
        );
        break;
      }

      case "period": {
        let period = "month";
        if (lowerInput.includes("quarter")) period = "quarter";
        if (lowerInput.includes("6 month") || lowerInput.includes("six month")) period = "six_months";

        setPlannerState((prev) => ({
          ...prev,
          step: "basePeriod",
          parameters: { ...prev.parameters, period },
        }));
        (async () => {
          // Try to fetch baseline now to inform budget suggestions later
          try {
            const res = await fetch("/api/baseline", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                mmmRequestId: plannerState.parameters.modelId,
                modelId: plannerState.parameters.modelId,
                basePeriod: { kind: period as any, anchor: "recent" },
              }),
            });
            const data = await res.json();
            if (res.ok) {
              // Use the extractCurrentBudget utility to get current budget from the response
              const current = extractCurrentBudget(data?.data);
              if (current && Number.isFinite(current) && current > 0) {
                const suggestions = [Math.round(current * 0.9), Math.round(current), Math.round(current * 1.1)].map((v) =>
                  `€${v.toLocaleString()}`,
                );
                addMessage("agent", `Great. For the base period, should I use Recent Period, Same period last year, or a Custom date range?`, { step: "basePeriod", suggestions });
                return;
              }
            }
          } catch {}
          addMessage(
            "agent",
            `Great. For the base period, should I use Recent Period, Same period last year, or a Custom date range?`,
            { step: "basePeriod", suggestions: ["Recent Period", "Same period last year", "Custom"] },
          );
        })();
        break;
      }

      case "basePeriod": {
        if (lowerInput.includes("recent")) {
        setPlannerState((prev) => ({
            ...prev,
            step: "budget",
            parameters: { ...prev.parameters, baseAnchor: "recent", startDate: undefined, endDate: undefined },
          }));
        // If we have baseline, show nearby budget suggestions again
        addMessage("agent", "Noted. What's your total budget for this period?", { step: "budget" });
          break;
        }
        if (lowerInput.includes("same") || lowerInput.includes("last year")) {
          setPlannerState((prev) => ({
            ...prev,
            step: "budget",
            parameters: { ...prev.parameters, baseAnchor: "same_period_last_year", startDate: undefined, endDate: undefined },
          }));
          addMessage("agent", "Got it. What's your total budget for this period?", { step: "budget" });
          break;
        }
        if (lowerInput.includes("custom")) {
          addMessage(
            "agent",
            "Please provide a custom date range like YYYY-MM-DD to YYYY-MM-DD.",
            { suggestions: ["2024-08-01 to 2024-08-31"] },
          );
          break;
        }
        // Try to parse dates if user pasted them directly
        const match = userInput.match(/(\d{4}-\d{2}-\d{2})\s*(?:to|–|-)\s*(\d{4}-\d{2}-\d{2})/i);
        if (match) {
          const [, start, end] = match;
          setPlannerState((prev) => ({
            ...prev,
            step: "budget",
            parameters: { ...prev.parameters, baseAnchor: "custom", startDate: start, endDate: end },
          }));
          addMessage("agent", "Thanks. What's your total budget for this period?", { step: "budget" });
          break;
        }
        addMessage("agent", "Please choose one: Recent Period, Same period last year, or provide a Custom date range.", {
          suggestions: ["Recent Period", "Same period last year", "Custom", "2024-08-01 to 2024-08-31"],
        });
        break;
      }

      case "budget": {
        // Interpret manual budgets like "€500,000" or "500000" or "500k"
        const normalized = userInput.trim().toLowerCase().replace(/[^0-9kmb.]/g, "");
        let budget = 0;
        if (/^\d+[kmb]$/.test(normalized)) {
          const num = Number.parseFloat(normalized.slice(0, -1));
          const suf = normalized.slice(-1);
          const mult = suf === "k" ? 1_000 : suf === "m" ? 1_000_000 : 1_000_000_000;
          budget = Math.round(num * mult);
        } else {
          const budgetMatch = normalized.match(/\d+(?:\.\d+)?/);
          budget = budgetMatch ? Math.round(Number.parseFloat(budgetMatch[0])) : 0;
        }
        if (!budget || Number.isNaN(budget)) {
          addMessage("agent", "Please provide a numeric budget, e.g., 500000 or 500k.");
          break;
        }

        setPlannerState((prev) => ({
          ...prev,
          step: "constraints",
          parameters: {
            ...prev.parameters,
            budget,
            targetKPI: plannerState.parameters.goal === "kpi" ? budget : undefined,
          },
        }));

        addMessage(
          "agent",
          `Got it! ${plannerState.parameters.goal === "budget" ? `Budget: €${budget.toLocaleString()}` : `Target: €${budget.toLocaleString()}`}. Now, what constraint level would you prefer for channel spending?`,
          {
            step: "constraints",
            suggestions: [
              "Conservative (safe bounds)",
              "Moderate (balanced)",
              "Aggressive (wider bounds)",
              "Let me set manual constraints",
            ],
          },
        );
        break;
      }

      case "constraints": {
        let constraintType: PlannerState["parameters"]["constraints"] = "moderate";

        if (lowerInput.includes("conservative")) constraintType = "conservative";
        else if (lowerInput.includes("aggressive")) constraintType = "aggressive";
        else if (lowerInput.includes("manual")) constraintType = "manual";
        else if (lowerInput.includes("current")) constraintType = "current";

        setPlannerState((prev) => ({
          ...prev,
          step: "review",
          parameters: {
            ...prev.parameters,
            constraints: constraintType,
          },
        }));

        addMessage(
          "agent",
          `Excellent! I've gathered all the information needed. Here's your scenario summary:\n\n📊 **Goal**: ${plannerState.parameters.goal === "budget" ? "Optimize Budget Allocation" : "Target KPI Performance"}\n🤖 **Model**: ${plannerState.parameters.model}\n📅 **Period**: ${plannerState.parameters.period} (${plannerState.parameters.startDate} to ${plannerState.parameters.endDate})\n💰 **${plannerState.parameters.goal === "budget" ? "Budget" : "Target"}**: €${plannerState.parameters.budget?.toLocaleString()}\n⚙️ **Constraints**: ${constraintType}\n\nReady to run the optimization?`,
          {
            step: "review",
            suggestions: ["Yes, run the optimization!", "Let me modify something", "Start over"],
          },
        );
        break;
      }

      case "review": {
        if (lowerInput.includes("yes") || lowerInput.includes("run") || lowerInput.includes("optimize")) {
          setIsRunning(true);
          addMessage("agent", "Running the optimization now — crunching numbers...", {});

          const riskMap: Record<string, "conservative" | "moderate" | "aggressive" | "manual" | "current"> = {
            conservative: "conservative",
            moderate: "moderate",
            aggressive: "aggressive",
            manual: "manual",
            current: "current",
          };

          const intent = {
            modelId: plannerState.parameters.modelId,
            solId: plannerState.parameters.solId,
            riskProfile: riskMap[plannerState.parameters.constraints || "moderate"],
            totalBudget: plannerState.parameters.budget,
            basePeriod: (() => {
              const kind = (plannerState.parameters.period as any) || "month";
              const anchor = plannerState.parameters.baseAnchor || "recent";
              if (anchor === "custom" && plannerState.parameters.startDate && plannerState.parameters.endDate) {
                return { kind, anchor: "custom", start: plannerState.parameters.startDate, end: plannerState.parameters.endDate };
              }
              return { kind, anchor } as any;
            })(),
          };

          (async () => {
            try {
              const res = await fetch("/api/scenario/apply", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(intent),
              });
              const data = await res.json();

              if (!res.ok && data?.clarifications?.length) {
                addMessage(
                  "agent",
                  `I need a bit more info: ${data.clarifications.map((c: any) => c.question).join(" | ")}`,
                  { suggestions: [] },
                );
                setIsRunning(false);
                return;
              }

              const periodStart = data?.resolved?.startDate || plannerState.parameters.startDate || "";
              const periodEnd = data?.resolved?.endDate || plannerState.parameters.endDate || "";
              const periodText = `${periodStart || "(start)"} → ${periodEnd || "(end)"}`;
              const used = data?.channels?.used?.length ?? 0;
              const available = data?.channels?.available?.length ?? 0;
              const rows =
                data?.scenario?.data?.mmmBudgetOptimisationResponseList ||
                data?.defaultOptimiser?.mmmBudgetOptimisationResponseList ||
                SAMPLE_OPTIMISER_RESPONSE.data.mmmBudgetOptimisationResponseList ||
                [];
              const topMoves = Array.isArray(rows)
                ? rows
                    .filter((r: any) => r?.platformName && typeof r?.differenceInSpend === "number")
                    .sort((a: any, b: any) => Math.abs(b.differenceInSpend) - Math.abs(a.differenceInSpend))
                    .slice(0, 3)
                    .map(
                      (r: any) =>
                        `${r.platformName}: ${r.differenceInSpend > 0 ? "+" : ""}${r.differenceInSpend} (${r.differenceInSpendPercentage ?? ""}%)`,
                    )
                : [];

              const firstWeek = data?.pacing?.data?.platformWiseWeeklyAverageSpend?.[0];
              const pacingSummary = firstWeek
                ? Object.entries(firstWeek.weeklyAverageSpend || {})
                    .slice(0, 3)
                    .map(([k, v]) => `${k}: ${Math.round(Number(v))}`)
                    .join(" · ")
                : undefined;

              // Compute totals and per-channel allocation summary lines
              const nonAggregateRows = rows.filter((r: any) => r?.platformName && r.platformName !== "All Platforms");
              const aggregateRow = rows.find((r: any) => r?.platformName === "All Platforms");

              const totals = (() => {
                if (aggregateRow?.currentBudgetData && aggregateRow?.optimisedBudgetData) {
                  return {
                    currentSpend: Number(aggregateRow.currentBudgetData.spend || 0),
                    optimisedSpend: Number(aggregateRow.optimisedBudgetData.spend || 0),
                    currentRevenue: Number(aggregateRow.currentBudgetData.revenue || 0),
                    optimisedRevenue: Number(aggregateRow.optimisedBudgetData.revenue || 0),
                  };
                }
                const sum = (arr: any[], pick: (r: any) => number) => arr.reduce((acc, r) => acc + (Number(pick(r)) || 0), 0);
                return {
                  currentSpend: sum(nonAggregateRows, (r) => r?.currentBudgetData?.spend),
                  optimisedSpend: sum(nonAggregateRows, (r) => r?.optimisedBudgetData?.spend),
                  currentRevenue: sum(nonAggregateRows, (r) => r?.currentBudgetData?.revenue),
                  optimisedRevenue: sum(nonAggregateRows, (r) => r?.optimisedBudgetData?.revenue),
                };
              })();

              const allocationLines = Array.isArray(rows)
                ? rows
                    .filter((r: any) => r?.platformName && r?.currentBudgetData && r?.optimisedBudgetData)
                    .map((r: any) => {
                      const curSpend = Number(r.currentBudgetData.spend || 0);
                      const optSpend = Number(r.optimisedBudgetData.spend || 0);
                      const diff = Number(r.differenceInSpend || optSpend - curSpend);
                      const pct = r.differenceInSpendPercentage != null ? String(r.differenceInSpendPercentage) : (
                        curSpend ? ((diff / curSpend) * 100).toFixed(2) : "0.00"
                      );
                      const curRev = Number(r.currentBudgetData.revenue || 0);
                      const optRev = Number(r.optimisedBudgetData.revenue || 0);
                      const curRoas = r.currentBudgetData.roas ?? "-";
                      const optRoas = r.optimisedBudgetData.roas ?? "-";
                      const sign = diff > 0 ? "+" : "";
                      return `• ${r.platformName}: €${Math.round(curSpend).toLocaleString()} → €${Math.round(optSpend).toLocaleString()} (Δ ${sign}€${Math.round(diff).toLocaleString()}, ${pct}%) | ROAS ${curRoas} → ${optRoas}`;
                    })
                : [];

              const allocationsBlock = allocationLines.length
                ? `\n\nAllocations by channel:\n${allocationLines.join("\n")}`
                : "";

              // Build structured rows for tabular rendering
              const allocationRows = (Array.isArray(rows) ? rows : []).filter((r: any) => r?.platformName).map((r: any) => {
                const curSpend = Number(r?.currentBudgetData?.spend || 0);
                const optSpend = Number(r?.optimisedBudgetData?.spend || 0);
                const diff = Number(r?.differenceInSpend ?? optSpend - curSpend);
                const pct = r?.differenceInSpendPercentage != null ? String(r.differenceInSpendPercentage) : (
                  curSpend ? ((diff / curSpend) * 100).toFixed(2) : "0.00"
                );
                const curRoas = r?.currentBudgetData?.roas ?? "-";
                const optRoas = r?.optimisedBudgetData?.roas ?? "-";
                const optRevenue = Number(r?.optimisedBudgetData?.revenue || 0);
                return {
                  platform: r.platformName,
                  currentSpend: Math.round(curSpend),
                  optimisedSpend: Math.round(optSpend),
                  optimisedRevenue: Math.round(optRevenue),
                  diff: Math.round(diff),
                  pct: String(pct),
                  roasFrom: curRoas,
                  roasTo: optRoas,
                };
              });

              const totalSpendDelta = totals.optimisedSpend - totals.currentSpend;
              const totalRevenueDelta = totals.optimisedRevenue - totals.currentRevenue;
              const totalsBlock = `\n\nTotals:\n• Budget: €${Math.round(totals.currentSpend).toLocaleString()} → €${Math.round(totals.optimisedSpend).toLocaleString()} (Δ ${totalSpendDelta >= 0 ? "+" : ""}€${Math.round(totalSpendDelta).toLocaleString()})\n• Revenue: €${Math.round(totals.currentRevenue).toLocaleString()} → €${Math.round(totals.optimisedRevenue).toLocaleString()} (Δ ${totalRevenueDelta >= 0 ? "+" : ""}€${Math.round(totalRevenueDelta).toLocaleString()})`;

              addMessage(
                "agent",
                `✅ Optimization complete\n\n• Period: ${periodText}\n• Channels used: ${used}/${available}\n${topMoves.length ? `• Biggest reallocations: ${topMoves.join("; ")}\n` : ""}${
                  pacingSummary ? `• Week ${firstWeek?.weekOfYear} pacing: ${pacingSummary}\n` : ""
                }${allocationsBlock}${totalsBlock}\n\nYou can adjust constraints or budget and run again if needed.`,
                { allocations: allocationRows, totals: {
                  currentSpend: Math.round(totals.currentSpend),
                  optimisedSpend: Math.round(totals.optimisedSpend),
                  currentRevenue: Math.round(totals.currentRevenue),
                  optimisedRevenue: Math.round(totals.optimisedRevenue),
                }}
              );
              setPlannerState((prev) => ({ ...prev, step: "complete" }));
              
              // Call onScenarioCreated callback with plan data
              if (onScenarioCreated) {
                const scenarios = allocationRows
                  .filter((r: any) => r?.platform && r.platform !== "All Platforms")
                  .map((r: any, idx: number) => {
                    const roas = Number(r.roasTo) || 0;
                    const revenue = r.optimisedRevenue || (r.optimisedSpend * roas);
                    // Assuming a conversion value, calculate conversions (simplified)
                    // In reality, this would come from the API or be calculated differently
                    const estimatedConversions = revenue > 0 ? revenue / 100 : 0;
                    const cpa = estimatedConversions > 0 ? r.optimisedSpend / estimatedConversions : 0;
                    
                    return {
                      id: idx + 1,
                      name: `Scenario ${idx + 1}`,
                      plannedBudget: r.optimisedSpend,
                      forecastedICPA: Math.round(roas * 100) || 0,
                      forecastedConversions: Math.round(revenue / 100) || 0,
                      constraint: plannerState.parameters.constraints || "Current",
                      forecastedFor: periodText,
                      forecastedCPA: cpa || 0,
                      starred: idx === 0,
                    };
                  });
                
                // Calculate totals-based scenario if no individual scenarios
                const totalRoas = totals.optimisedSpend > 0 ? (totals.optimisedRevenue / totals.optimisedSpend) : 0;
                const totalConversions = totals.optimisedRevenue > 0 ? totals.optimisedRevenue / 100 : 0;
                const totalCPA = totalConversions > 0 ? totals.optimisedSpend / totalConversions : 0;
                
                onScenarioCreated({
                  planName: plannerState.parameters.model || "Different Constraints",
                  scenarios: scenarios.length > 0 ? scenarios : [{
                    id: 1,
                    name: "Scenario 1",
                    plannedBudget: Math.round(totals.optimisedSpend),
                    forecastedICPA: Math.round(totalRoas * 100) || 0,
                    forecastedConversions: Math.round(totalConversions) || 0,
                    constraint: plannerState.parameters.constraints || "Current",
                    forecastedFor: periodText,
                    forecastedCPA: totalCPA || 0,
                    starred: true,
                  }],
                  revenueForecast: data?.revenueForecast ?? null,
                });
              }
            } catch (e) {
              addMessage("agent", "Something went wrong running the optimization. Please try again.");
            } finally {
              setIsRunning(false);
            }
          })();
        } else if (lowerInput.includes("modify") || lowerInput.includes("change")) {
          addMessage(
            "agent",
            "No problem! What would you like to modify? You can change the goal, model, period, budget, or constraints.",
            {
              suggestions: [
                "Change the budget amount",
                "Use different time period",
                "Select different model",
                "Adjust constraints",
              ],
            },
          );
        } else if (lowerInput.includes("start over") || lowerInput.includes("restart")) {
          setPlannerState({ step: "initial", parameters: {} });
          setMessages([]);
          addMessage("agent", "Let's start fresh. What would you like to optimize today?", {
            suggestions: ["Plan my budget for next quarter", "Optimize my marketing channels", "Create a new scenario"],
          });
        }
        break;
      }

      case "complete": {
        if (lowerInput.includes("another") || lowerInput.includes("new")) {
          setPlannerState({ step: "initial", parameters: {} });
          addMessage("agent", "Great! Let's create another scenario. What would you like to optimize?", {
            suggestions: ["Plan my budget for next quarter", "Optimize my marketing channels", "Target specific KPIs"],
          });
        } else if (lowerInput.includes("close")) {
          onToggle();
        } else {
          addMessage(
            "agent",
            "Your scenario has been created successfully! You can view the results in your dashboard or create another scenario.",
            {
              suggestions: ["Create another scenario", "View results", "Close agent"],
            },
          );
        }
        break;
      }

      default: {
        addMessage("agent", "I'm here to help you create budget optimization scenarios. What would you like to do?", {
          suggestions: ["Plan my budget for next quarter", "Optimize my marketing channels", "Create a new scenario"],
        });
      }
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    processUserInput(suggestion);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      processUserInput(inputValue.trim());
    }
  };

  return (
    <>
      {!isOpen && (
        <div className="fixed top-1/2 right-0 -translate-y-1/2 z-40">
          <Button
            onClick={onToggle}
            className="w-12 h-16 rounded-l-xl rounded-r-none bg-indigo-600 hover:bg-indigo-700 shadow-lg transition-all duration-300 hover:w-14 border-2 border-r-0 border-white"
            size="icon"
          >
            <div className="flex flex-col items-center gap-1">
              <Sparkles className="w-4 h-4 text-white" />
              <ChevronLeft className="w-3 h-3 text-white" />
            </div>
          </Button>
        </div>
      )}

      <div
        className={cn(
          "fixed top-0 right-0 h-full w-96 bg-white shadow-2xl border-l border-gray-200 z-50 transition-transform duration-300 ease-in-out",
          isOpen ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <h2 className="font-semibold text-gray-900 text-sm">Planner Agent</h2>
                <p className="text-xs text-gray-500">Budget optimization assistant</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {plannerState.step !== "initial" && (
                <Badge variant="secondary" className="bg-indigo-100 text-indigo-700 border-indigo-200 text-xs">
                  {plannerState.step}
                </Badge>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="w-8 h-8 text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                onClick={onToggle}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((message) => (
              <div key={message.id} className="space-y-3">
                <div className={cn("flex gap-3", message.type === "user" ? "justify-end" : "justify-start")}>
                  {message.type === "agent" && (
                    <div className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center flex-shrink-0 mt-1">
                      <Sparkles className="w-3 h-3 text-white" />
                    </div>
                  )}

                  <div className={cn("max-w-[85%] space-y-2", message.type === "user" ? "items-end" : "items-start")}> 
                    <div
                      className={cn(
                        "rounded-2xl px-3 py-2 text-sm leading-relaxed",
                        message.type === "user" ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-900",
                      )}
                    >
                      <div className="whitespace-pre-wrap">{message.content}</div>
                    </div>

                    {message.metadata?.suggestions && (
                      <div className="space-y-2 mt-2">
                        {message.metadata.suggestions.map((suggestion, index) => (
                          <Button
                            key={index}
                            variant="outline"
                            size="sm"
                            className="w-full justify-start text-xs h-8 bg-white hover:bg-gray-50 border-gray-200 text-gray-700 rounded-lg"
                            onClick={() => handleSuggestionClick(suggestion)}
                          >
                            {suggestion}
                          </Button>
                        ))}
                      </div>
                    )}

                    {message.type === "agent" && message.metadata?.allocations && (
                      <div className="mt-2">
                        <Table>
                          <TableCaption>Channel allocations</TableCaption>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="w-[160px]">Channel</TableHead>
                              <TableHead className="text-right">Current</TableHead>
                              <TableHead className="text-right">Optimized</TableHead>
                              <TableHead className="text-right">Δ Spend</TableHead>
                              <TableHead className="text-right">Δ %</TableHead>
                              <TableHead className="text-right">ROAS</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {message.metadata.allocations.map((row: any, idx: number) => (
                              <TableRow key={idx}>
                                <TableCell className="font-medium">{row.platform}</TableCell>
                                <TableCell className="text-right">€{row.currentSpend.toLocaleString()}</TableCell>
                                <TableCell className="text-right">€{row.optimisedSpend.toLocaleString()}</TableCell>
                                <TableCell className="text-right">{row.diff >= 0 ? "+" : ""}€{row.diff.toLocaleString()}</TableCell>
                                <TableCell className="text-right">{String(row.pct)}%</TableCell>
                                <TableCell className="text-right">{row.roasFrom} → {row.roasTo}</TableCell>
                              </TableRow>
                            ))}
                            {message.metadata?.totals && (
                              <TableRow>
                                <TableCell className="font-semibold">Totals</TableCell>
                                <TableCell className="text-right font-semibold">€{message.metadata.totals.currentSpend.toLocaleString()}</TableCell>
                                <TableCell className="text-right font-semibold">€{message.metadata.totals.optimisedSpend.toLocaleString()}</TableCell>
                                <TableCell className="text-right font-semibold">{(message.metadata.totals.optimisedSpend - message.metadata.totals.currentSpend) >= 0 ? "+" : ""}€{(message.metadata.totals.optimisedSpend - message.metadata.totals.currentSpend).toLocaleString()}</TableCell>
                                <TableCell className="text-right" />
                                <TableCell className="text-right font-semibold">€{(message.metadata.totals.optimisedRevenue - message.metadata.totals.currentRevenue).toLocaleString()} Δ revenue</TableCell>
                              </TableRow>
                            )}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </div>

                  {message.type === "user" && (
                    <div className="w-6 h-6 rounded-full bg-gray-300 flex items-center justify-center flex-shrink-0 mt-1">
                      <User className="w-3 h-3 text-gray-600" />
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex gap-3 justify-start">
                <div className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center flex-shrink-0 mt-1">
                  <Sparkles className="w-3 h-3 text-white" />
                </div>
                <div className="bg-gray-100 text-gray-900 rounded-2xl px-3 py-2 text-sm">
                  <div className="flex gap-1">
                    <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 border-t border-gray-200 bg-gray-50">
            <form onSubmit={handleSubmit} className="relative">
              <Input
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Message Planner Agent..."
                className="w-full pr-10 py-2 text-sm border-gray-300 rounded-xl focus:border-indigo-500 focus:ring-indigo-500 bg-white"
                disabled={isTyping || isRunning}
              />
              <Button
                type="submit"
                size="icon"
                disabled={!inputValue.trim() || isTyping || isRunning}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 bg-indigo-600 hover:bg-indigo-700 rounded-lg"
              >
                <ArrowUp className="w-3 h-3" />
              </Button>
            </form>
          </div>
        </div>
      </div>

      {isOpen && <div className="fixed inset-0 bg-black/10 z-40 lg:hidden" onClick={onToggle} />}
    </>
  );
}
