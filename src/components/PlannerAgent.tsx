"use client";

import { ChatPane } from "@/components/ChatPane";
import { ParamTray } from "@/components/ParamTray";
import { useState } from "react";
import type { ScenarioIntent, ScenarioResult, Clarification } from "@/lib/types";

interface PlannerAgentProps {
  onScenarioCreated?: (planData: any) => void;
}

export function PlannerAgent({ onScenarioCreated }: PlannerAgentProps) {
  const [intent, setIntent] = useState<ScenarioIntent>({});
  const [result, setResult] = useState<ScenarioResult | undefined>(undefined);
  const [clarifications, setClarifications] = useState<Clarification[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleScenarioApply = async (scenarioIntent: ScenarioIntent) => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/scenario/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(scenarioIntent),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.clarifications) {
          setClarifications(data.clarifications);
        } else {
          throw new Error(data.error || "Failed to apply scenario");
        }
        return;
      }

      setResult(data);
      setClarifications([]);
      
      // Extract scenario data for the results view
      if (onScenarioCreated) {
        const rows = data?.scenario?.data?.mmmBudgetOptimisationResponseList || [];
        const aggregateRow = rows.find((r: any) => r?.platformName === "All Platforms");
        const nonAggregateRows = rows.filter((r: any) => r?.platformName && r.platformName !== "All Platforms");
        
        // Calculate totals
        const totals = aggregateRow?.optimisedBudgetData 
          ? {
              spend: Number(aggregateRow.optimisedBudgetData.spend || 0),
              revenue: Number(aggregateRow.optimisedBudgetData.revenue || 0),
            }
          : {
              spend: nonAggregateRows.reduce((sum, r) => sum + Number(r?.optimisedBudgetData?.spend || 0), 0),
              revenue: nonAggregateRows.reduce((sum, r) => sum + Number(r?.optimisedBudgetData?.revenue || 0), 0),
            };
        
        const scenarios = nonAggregateRows.map((r: any, idx: number) => {
          const spend = Number(r?.optimisedBudgetData?.spend || 0);
          const revenue = Number(r?.optimisedBudgetData?.revenue || 0);
          const roas = Number(r?.optimisedBudgetData?.roas || 0);
          const estimatedConversions = revenue > 0 ? revenue / 100 : 0;
          const cpa = estimatedConversions > 0 ? spend / estimatedConversions : 0;
          
          return {
            id: idx + 1,
            name: `Scenario ${idx + 1}`,
            plannedBudget: Math.round(spend),
            forecastedICPA: Math.round(roas * 100) || 0,
            forecastedConversions: Math.round(estimatedConversions) || 0,
            constraint: "Current",
            forecastedFor: data?.resolved?.timePeriod || "Month",
            forecastedCPA: cpa || 0,
            starred: idx === 0,
          };
        });
        
        const totalRoas = totals.spend > 0 ? (totals.revenue / totals.spend) : 0;
        const totalConversions = totals.revenue > 0 ? totals.revenue / 100 : 0;
        const totalCPA = totalConversions > 0 ? totals.spend / totalConversions : 0;
        
        onScenarioCreated({
          planName: "Different Constraints",
          scenarios: scenarios.length > 0 ? scenarios : [{
            id: 1,
            name: "Scenario 1",
            plannedBudget: Math.round(totals.spend),
            forecastedICPA: Math.round(totalRoas * 100) || 0,
            forecastedConversions: Math.round(totalConversions) || 0,
            constraint: "Current",
            forecastedFor: data?.resolved?.timePeriod || "Month",
            forecastedCPA: totalCPA || 0,
            starred: true,
          }],
          revenueForecast: data?.revenueForecast ?? null,
        });
      }
    } catch (error) {
      console.error("Error applying scenario:", error);
      setClarifications([{
        question: "Error applying scenario. Please try again.",
        fieldPath: "",
        kind: "text",
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ChatPane
            onScenarioApply={handleScenarioApply}
            clarifications={clarifications}
            setClarifications={setClarifications}
            isLoading={isLoading}
          />
        </div>
        <div className="lg:col-span-1">
          <ParamTray intent={intent} clarifications={clarifications} result={result} />
        </div>
      </div>
    </div>
  );
}

