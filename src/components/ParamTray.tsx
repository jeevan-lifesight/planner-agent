"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Info, BarChart3, Target } from "lucide-react";
import type { ScenarioIntent, Clarification, ScenarioResult } from "@/lib/types";

interface ParamTrayProps {
  intent: ScenarioIntent;
  clarifications: Clarification[];
  result?: ScenarioResult;
}

export function ParamTray({ intent, clarifications, result }: ParamTrayProps) {
  const getStatusColor = (value: unknown) => {
    if (value) return "bg-green-100 text-green-800";
    return "bg-gray-100 text-gray-600";
  };

  const getStatusText = (value: unknown) => {
    if (value) return "✓ Set";
    return "Not set";
  };

  return (
    <div className="space-y-4">
      {/* Current Intent Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Scenario Intent
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">MMM Request ID</span>
              <Badge className={getStatusColor(intent.mmmRequestId)}>
                {getStatusText(intent.mmmRequestId)}
              </Badge>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Risk Profile</span>
              <Badge className={getStatusColor(intent.riskProfile)}>
                {intent.riskProfile || "Not set"}
              </Badge>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Total Budget</span>
              <Badge className={getStatusColor(intent.totalBudget)}>
                {intent.totalBudget ? `€${intent.totalBudget.toLocaleString()}` : "Not set"}
              </Badge>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Base Period</span>
              <Badge className={getStatusColor(intent.basePeriod)}>
                {intent.basePeriod ? `${intent.basePeriod.kind} (${intent.basePeriod.anchor})` : "Not set"}
              </Badge>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Channels</span>
              <Badge className={getStatusColor(intent.enabledChannels?.length)}>
                {intent.enabledChannels?.length ? `${intent.enabledChannels.length} selected` : "All channels"}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Clarifications Needed */}
      {clarifications.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-600">
              <Info className="h-5 w-5" />
              Questions to Answer
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {clarifications.map((clarification, index) => (
                <div key={index} className="text-sm p-2 bg-amber-50 rounded border-l-4 border-amber-400">
                  <p className="font-medium text-amber-800">{clarification.question}</p>
                  <p className="text-amber-600 text-xs mt-1">
                    Answer in the chat above using natural language
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results Summary */}
      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-600">
              <BarChart3 className="h-5 w-5" />
              Results Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Period</span>
                <span className="text-sm text-gray-600">
                  {result.resolved.startDate} to {result.resolved.endDate}
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Channels Used</span>
                <span className="text-sm text-gray-600">
                  {result.channels.used.length} of {result.channels.available.length}
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Status</span>
                <Badge className="bg-green-100 text-green-800">
                  ✓ Complete
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Help Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-blue-600">
            <Info className="h-5 w-5" />
            How to Use
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-gray-600 space-y-2">
            <p>• Chat naturally with the AI to create scenarios</p>
            <p>• Use examples like &quot;Conservative Q3 2024 €150k&quot;</p>
            <p>• Answer any follow-up questions in the chat</p>
            <p>• The AI will guide you through the process</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
