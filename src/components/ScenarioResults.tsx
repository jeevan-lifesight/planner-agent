"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, Star, Settings, Download, TrendingUp, TrendingDown } from "lucide-react";
import { useState, useEffect } from "react";
import type { RevenueForecastResult, RevenueForecastPoint } from "@/lib/types";

interface ScenarioData {
  id: number;
  name: string;
  plannedBudget: number;
  forecastedICPA: number;
  forecastedConversions: number;
  constraint: string;
  forecastedFor: string;
  forecastedCPA: number;
  starred?: boolean;
}

interface MetricCardProps {
  title: string;
  value: string;
  change?: string;
  trend?: "up" | "down";
  isPositive?: boolean;
}

function MetricCard({ title, value, change, trend, isPositive }: MetricCardProps) {
  const changeTone = isPositive === undefined ? "text-gray-500" : isPositive ? "text-green-600" : "text-red-600";
  return (
    <Card className="border border-gray-200">
      <CardContent className="p-6">
        <div className="text-sm text-gray-600 mb-2">{title}</div>
        <div className="flex items-baseline gap-2">
          <div className="text-2xl font-semibold text-gray-900">{value}</div>
          {change && (
            <div
              className={`flex items-center gap-1 text-sm font-medium ${changeTone}`}
            >
              {change}
              {trend === "up" && <TrendingUp className="w-4 h-4" />}
              {trend === "down" && <TrendingDown className="w-4 h-4" />}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface ScenarioResultsProps {
  planName: string;
  scenarios: ScenarioData[];
  revenueForecast?: RevenueForecastResult | null;
  onBack: () => void;
}

export function ScenarioResults({ planName, scenarios, revenueForecast, onBack }: ScenarioResultsProps) {
  const [selectedScenario, setSelectedScenario] = useState<ScenarioData | null>(scenarios[0] || null);
  const [activeTab, setActiveTab] = useState("recommendations");

  // Update selected scenario if scenarios change
  useEffect(() => {
    if (scenarios.length > 0 && (!selectedScenario || !scenarios.find(s => s.id === selectedScenario.id))) {
      setSelectedScenario(scenarios[0]);
    }
  }, [scenarios, selectedScenario]);

  // Calculate metrics from selected scenario
  const currentBudget = selectedScenario?.plannedBudget || 0;
  const plannedBudget = selectedScenario?.plannedBudget || 0;
  const forecastedConversions = selectedScenario?.forecastedConversions || 0;
  const forecastedICPA = selectedScenario?.forecastedICPA || 0;
  const forecastedCPA = selectedScenario?.forecastedCPA || 0;

  const revenueForecastData = revenueForecast ?? null;
  const forecastedRevenueTotal = revenueForecastData?.totalRevenue
    ?? revenueForecastData?.forecastedData?.reduce((sum, point) => sum + (Number(point.total) || 0), 0)
    ?? 0;
  const baselineRevenueTotal = revenueForecastData?.baselineData?.reduce((sum, point) => sum + (Number(point.total) || 0), 0) ?? 0;
  const revenueChange = baselineRevenueTotal > 0
    ? (((forecastedRevenueTotal - baselineRevenueTotal) / baselineRevenueTotal) * 100).toFixed(2)
    : null;

  // Calculate current metrics (using scenario data as baseline, or derive from forecasted)
  // In a real app, these would come from the API response
  const currentConversions = Math.round(forecastedConversions * 0.89); // Estimate 89% of forecasted
  const currentICPA = forecastedICPA;
  const currentCPA = forecastedCPA * 1.15; // Estimate 15% higher than forecasted

  // Calculate changes
  const conversionChange = currentConversions > 0 
    ? (((forecastedConversions - currentConversions) / currentConversions) * 100).toFixed(2)
    : "0";
  const cpaChange = currentCPA > 0
    ? (((currentCPA - forecastedCPA) / currentCPA) * 100).toFixed(2)
    : "0";

  const baselineRows = (revenueForecastData?.baselineData ?? []).slice(-10);
  const forecastRows = (revenueForecastData?.forecastedData ?? []).slice(0, 10);

  // Mock recommendations data - in production this would come from the API
  const recommendations = [
    {
      platform: "Consumer Promotions",
      currentBudget: 30925,
      recommendedBudget: 29681,
      change: -4.02,
      currentConversions: 258,
      predictedConversions: 256,
      conversionChange: -0.78,
      currentCPA: 119.86,
    },
    {
      platform: "Facebook",
      currentBudget: 33716,
      recommendedBudget: 35401,
      change: 5,
      currentConversions: 323,
      predictedConversions: 326,
      conversionChange: 0.93,
      currentCPA: 104.38,
    },
    {
      platform: "Google",
      currentBudget: 14868,
      recommendedBudget: 14124,
      change: -5,
      currentConversions: 99,
      predictedConversions: 98,
      conversionChange: -1.01,
      currentCPA: 150.18,
    },
    {
      platform: "Tiktok",
      currentBudget: 32320,
      recommendedBudget: 33936,
      change: 5,
      currentConversions: 227,
      predictedConversions: 230,
      conversionChange: 1.32,
      currentCPA: 142.38,
    },
    {
      platform: "Referral",
      currentBudget: 19408,
      recommendedBudget: 18437,
      change: -5,
      currentConversions: 173,
      predictedConversions: 172,
      conversionChange: -0.58,
      currentCPA: 112.18,
    },
    {
      platform: "Paid Social",
      currentBudget: 6896,
      recommendedBudget: 6551,
      change: -5,
      currentConversions: 94,
      predictedConversions: 93,
      conversionChange: -1.06,
      currentCPA: 73.36,
    },
    {
      platform: "All Platforms",
      currentBudget: Math.round(currentBudget),
      recommendedBudget: Math.round(plannedBudget),
      change: 0,
      currentConversions: currentConversions,
      predictedConversions: Math.round(forecastedConversions),
      conversionChange: parseFloat(conversionChange),
      currentCPA: currentCPA,
    },
  ];

  // Format currency values
  const formatCurrency = (value: number) => {
    return `$${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  };

  const formatNumber = (value: number, fractionDigits = 2) => {
    return value.toLocaleString(undefined, { maximumFractionDigits: fractionDigits });
  };

  const formatDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  };

  if (!selectedScenario && scenarios.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">No scenarios available</p>
          <Button onClick={onBack} className="mt-4">
            <ChevronLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={onBack} className="text-gray-600 hover:text-gray-900">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span className="font-medium text-gray-900">Planner</span>
            <span>/</span>
            <span>{planName}</span>
          </div>
        </div>
      </div>

      <div className="flex">
        {/* Left Sidebar - Scenarios */}
        <div className="w-80 bg-white border-r border-gray-200 p-4 space-y-4 h-[calc(100vh-73px)] overflow-y-auto">
          <Select value={planName}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={planName}>{planName}</SelectItem>
            </SelectContent>
          </Select>

          {scenarios.map((scenario) => (
            <Card
              key={scenario.id}
              className={`cursor-pointer transition-all ${
                selectedScenario?.id === scenario.id
                  ? "border-indigo-600 bg-indigo-50"
                  : "border-gray-200 hover:border-gray-300"
              }`}
              onClick={() => setSelectedScenario(scenario)}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900">{scenario.name}</span>
                    {scenario.starred && <Star className="w-4 h-4 text-yellow-500 fill-current" />}
                  </div>
                  <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                    <Settings className="w-4 h-4 text-gray-400" />
                  </Button>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Planned Budget</span>
                    <span className="font-medium text-gray-900">{formatCurrency(scenario.plannedBudget)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Forecasted iCPA</span>
                    <span className="font-medium text-gray-900">{formatCurrency(scenario.forecastedICPA)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Forecasted Conversions</span>
                    <span className="font-medium text-gray-900">{scenario.forecastedConversions.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Constraint</span>
                    <span className="font-medium text-gray-900">{scenario.constraint}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Forecasted For</span>
                    <span className="font-medium text-gray-900">{scenario.forecastedFor}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Forecasted CPA</span>
                    <span className="font-medium text-gray-900">{formatCurrency(scenario.forecastedCPA)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Main Content */}
        <div className="flex-1 p-6">
          {/* Scenario Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-semibold text-gray-900">{selectedScenario?.name || "Scenario"}</h2>
              {selectedScenario?.starred && <Star className="w-5 h-5 text-yellow-500 fill-current" />}
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <MetricCard title="Current Budget" value={formatCurrency(currentBudget)} />
            <MetricCard title="Current Conversions" value={currentConversions.toLocaleString()} />
            <MetricCard title="Current iCPA" value={formatCurrency(currentICPA)} />
            <MetricCard title="Current CPA" value={formatCurrency(Math.round(currentCPA))} />
            <MetricCard 
              title="Planned Budget" 
              value={formatCurrency(plannedBudget)} 
              change="0%" 
            />
            <MetricCard 
              title="Forecasted Total Conversions" 
              value={forecastedConversions.toFixed(2)} 
              change={`${conversionChange}%`}
              trend="up"
              isPositive={parseFloat(conversionChange) > 0}
            />
            <MetricCard 
              title="Forecasted iCPA" 
              value={formatCurrency(forecastedICPA)} 
              change="0%" 
            />
            <MetricCard 
              title="Forecasted CPA" 
              value={formatCurrency(forecastedCPA)} 
              change={`${cpaChange}%`}
              trend="down"
              isPositive={parseFloat(cpaChange) > 0}
            />
            {revenueForecastData && (
              <MetricCard
                title="Forecasted Revenue"
                value={formatCurrency(forecastedRevenueTotal)}
                change={revenueChange ? `${revenueChange}%` : undefined}
                trend={revenueChange ? (parseFloat(revenueChange) >= 0 ? "up" : "down") : undefined}
                isPositive={!revenueChange ? undefined : parseFloat(revenueChange) >= 0}
              />
            )}
          </div>

          {revenueForecastData && (
            <Card className="border border-gray-200 mb-6">
              <CardContent className="p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Revenue Forecast</h3>
                    <p className="text-sm text-gray-600">Baseline and projected revenue by day</p>
                  </div>
                  <div className="text-right text-sm text-gray-500">
                    <div>Baseline Total: {formatCurrency(baselineRevenueTotal)}</div>
                    <div>Forecast Total: {formatCurrency(forecastedRevenueTotal)}</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 mb-3">Recent Baseline</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50 border-b border-gray-200">
                          <tr>
                            <th className="text-left py-2 px-3 text-xs font-medium text-gray-600">Date</th>
                            <th className="text-right py-2 px-3 text-xs font-medium text-gray-600">Revenue</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {baselineRows.map((point: RevenueForecastPoint, idx: number) => (
                            <tr key={`${point.curr_ds}-${idx}`} className="hover:bg-gray-50">
                              <td className="py-2 px-3 text-gray-700">{formatDate(point.curr_ds)}</td>
                              <td className="py-2 px-3 text-right text-gray-900">{formatCurrency(point.total)}</td>
                            </tr>
                          ))}
                          {baselineRows.length === 0 && (
                            <tr>
                              <td colSpan={2} className="py-3 text-center text-gray-500">
                                Baseline data unavailable
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 mb-3">Projected Revenue</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50 border-b border-gray-200">
                          <tr>
                            <th className="text-left py-2 px-3 text-xs font-medium text-gray-600">Date</th>
                            <th className="text-right py-2 px-3 text-xs font-medium text-gray-600">Forecast</th>
                            <th className="text-right py-2 px-3 text-xs font-medium text-gray-600">Lower</th>
                            <th className="text-right py-2 px-3 text-xs font-medium text-gray-600">Upper</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {forecastRows.map((point: RevenueForecastPoint, idx: number) => (
                            <tr key={`${point.curr_ds}-${idx}`} className="hover:bg-gray-50">
                              <td className="py-2 px-3 text-gray-700">{formatDate(point.curr_ds)}</td>
                              <td className="py-2 px-3 text-right text-gray-900">{formatCurrency(point.total)}</td>
                              <td className="py-2 px-3 text-right text-gray-500">{point.lowerBound != null ? formatCurrency(point.lowerBound) : "-"}</td>
                              <td className="py-2 px-3 text-right text-gray-500">{point.upperBound != null ? formatCurrency(point.upperBound) : "-"}</td>
                            </tr>
                          ))}
                          {forecastRows.length === 0 && (
                            <tr>
                              <td colSpan={4} className="py-3 text-center text-gray-500">
                                Forecast data unavailable
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Tabs */}
          <div className="border-b border-gray-200 mb-6">
            <div className="flex gap-6">
              {["recommendations", "conversions", "worksheet", "curves"].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === tab
                      ? "border-indigo-600 text-indigo-600"
                      : "border-transparent text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {tab === "recommendations" && "Recommendations"}
                  {tab === "conversions" && "Forecasted Conversions"}
                  {tab === "worksheet" && "Budget Worksheet"}
                  {tab === "curves" && "Saturation Curves"}
                </button>
              ))}
            </div>
          </div>

          {/* Recommendations Table */}
          {activeTab === "recommendations" && (
            <Card className="border border-gray-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Recommendations</h3>
                  <div className="flex items-center gap-2">
                    <Select defaultValue="overall">
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="overall">Overall</SelectItem>
                        <SelectItem value="platform">By Platform</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button variant="outline" size="sm">
                      <Download className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="text-left py-3 px-4 text-xs font-medium text-gray-600">Platform</th>
                        <th className="text-right py-3 px-4 text-xs font-medium text-gray-600">Current Budget</th>
                        <th className="text-right py-3 px-4 text-xs font-medium text-gray-600">Recommended Budget</th>
                        <th className="text-right py-3 px-4 text-xs font-medium text-gray-600">
                          Current Inc. Conversions
                        </th>
                        <th className="text-right py-3 px-4 text-xs font-medium text-gray-600">
                          Predicted Inc. Conversions
                        </th>
                        <th className="text-right py-3 px-4 text-xs font-medium text-gray-600">Current Inc. CPA</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {recommendations.map((rec, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="py-3 px-4 text-sm font-medium text-gray-900">{rec.platform}</td>
                          <td className="py-3 px-4 text-sm text-right text-gray-600">
                            {formatCurrency(rec.currentBudget)}
                          </td>
                          <td className="py-3 px-4 text-sm text-right">
                            <div className="flex items-center justify-end gap-2">
                              <span
                                className={
                                  rec.change < 0
                                    ? "text-red-600 font-medium"
                                    : rec.change > 0
                                      ? "text-green-600 font-medium"
                                      : "text-gray-900"
                                }
                              >
                                {formatCurrency(rec.recommendedBudget)}
                              </span>
                              <span
                                className={`text-xs ${rec.change < 0 ? "text-red-600" : rec.change > 0 ? "text-green-600" : "text-gray-600"}`}
                              >
                                {rec.change > 0 ? "+" : ""}
                                {rec.change}%
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-sm text-right text-gray-600">{rec.currentConversions}</td>
                          <td className="py-3 px-4 text-sm text-right">
                            <div className="flex items-center justify-end gap-2">
                              <span
                                className={
                                  rec.conversionChange < 0 ? "text-red-600 font-medium" : "text-green-600 font-medium"
                                }
                              >
                                {rec.predictedConversions}
                              </span>
                              <span
                                className={`text-xs ${rec.conversionChange < 0 ? "text-red-600" : "text-green-600"}`}
                              >
                                {rec.conversionChange > 0 ? "+" : ""}
                                {rec.conversionChange.toFixed(2)}%
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-sm text-right text-gray-600">{formatCurrency(rec.currentCPA)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h4 className="text-sm font-semibold text-gray-900 mb-2">Current - Optimized Budget</h4>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Placeholder for other tabs */}
          {activeTab !== "recommendations" && (
            <Card className="border border-gray-200">
              <CardContent className="p-6">
                <p className="text-gray-600 text-center py-8">
                  {activeTab === "conversions" && "Forecasted Conversions view coming soon"}
                  {activeTab === "worksheet" && "Budget Worksheet view coming soon"}
                  {activeTab === "curves" && "Saturation Curves view coming soon"}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
