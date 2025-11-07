"use client";

import { PlannerAgent } from "@/components/PlannerAgent";
import { PlannerAgentGPT } from "@/components/PlannerAgentGPT";
import { PlannerAgentSlideout } from "@/components/PlannerAgentSlideout";
import { PlannerDashboard } from "@/components/PlannerDashboard";
import { ScenarioResults } from "@/components/ScenarioResults";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";

export default function Home() {
  const [agentVersion, setAgentVersion] = useState<"classic" | "gpt" | "slideout">("slideout");
  const [isSlideoutOpen, setIsSlideoutOpen] = useState(false);
  const [currentView, setCurrentView] = useState<"dashboard" | "results">("dashboard");
  const [currentPlan, setCurrentPlan] = useState<any>(null);

  const handleScenarioCreated = (planData: any) => {
    setCurrentPlan(planData);
    setCurrentView("results");
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {currentView === "dashboard" ? (
        <>
          <PlannerDashboard />

          <div className="fixed top-4 right-4 z-40">
            <div className="flex gap-2 bg-white rounded-lg shadow-sm border p-1">
              <Button
                variant={agentVersion === "classic" ? "default" : "ghost"}
                size="sm"
                onClick={() => setAgentVersion("classic")}
                className="text-xs"
              >
                Classic
              </Button>
              <Button
                variant={agentVersion === "gpt" ? "default" : "ghost"}
                size="sm"
                onClick={() => setAgentVersion("gpt")}
                className="text-xs"
              >
                GPT Style
              </Button>
              <Button
                variant={agentVersion === "slideout" ? "default" : "ghost"}
                size="sm"
                onClick={() => {
                  setAgentVersion("slideout");
                  setIsSlideoutOpen(true);
                }}
                className="text-xs"
              >
                Slide-out
              </Button>
            </div>
          </div>

          {agentVersion === "classic" && <PlannerAgent onScenarioCreated={handleScenarioCreated} />}
          {agentVersion === "gpt" && <PlannerAgentGPT onScenarioCreated={handleScenarioCreated} />}
          {agentVersion === "slideout" && (
            <PlannerAgentSlideout
              isOpen={isSlideoutOpen}
              onToggle={() => setIsSlideoutOpen(!isSlideoutOpen)}
              onScenarioCreated={handleScenarioCreated}
            />
          )}
        </>
      ) : (
        <>
          <ScenarioResults
            planName={currentPlan?.planName || "Different Constraints"}
            scenarios={
              currentPlan?.scenarios || [
                {
                  id: 1,
                  name: "Scenario 1",
                  plannedBudget: 138133,
                  forecastedICPA: 118,
                  forecastedConversions: 8783.46,
                  constraint: "Current",
                  forecastedFor: "Month",
                  forecastedCPA: 15.73,
                  starred: true,
                },
              ]
            }
            revenueForecast={currentPlan?.revenueForecast}
            onBack={() => setCurrentView("dashboard")}
          />

          {/* Agent version toggle - positioned in top right */}
          <div className="fixed top-4 right-4 z-50">
            <div className="flex gap-2 bg-white rounded-lg shadow-lg border p-1">
              <Button
                variant={agentVersion === "classic" ? "default" : "ghost"}
                size="sm"
                onClick={() => setAgentVersion("classic")}
                className="text-xs"
              >
                Classic
              </Button>
              <Button
                variant={agentVersion === "gpt" ? "default" : "ghost"}
                size="sm"
                onClick={() => setAgentVersion("gpt")}
                className="text-xs"
              >
                GPT Style
              </Button>
              <Button
                variant={agentVersion === "slideout" ? "default" : "ghost"}
                size="sm"
                onClick={() => {
                  setAgentVersion("slideout");
                  setIsSlideoutOpen(true);
                }}
                className="text-xs"
              >
                Slide-out
              </Button>
            </div>
          </div>

          {/* Render agent components based on selected version */}
          {agentVersion === "classic" && <PlannerAgent onScenarioCreated={handleScenarioCreated} />}
          {agentVersion === "gpt" && <PlannerAgentGPT onScenarioCreated={handleScenarioCreated} />}
          {agentVersion === "slideout" && (
            <PlannerAgentSlideout
              isOpen={isSlideoutOpen}
              onToggle={() => setIsSlideoutOpen(!isSlideoutOpen)}
              onScenarioCreated={handleScenarioCreated}
            />
          )}
        </>
      )}
      <Toaster />
    </div>
  );
}
