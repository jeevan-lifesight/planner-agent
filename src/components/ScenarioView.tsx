"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import type { ScenarioResult } from "@/lib/types";

interface ScenarioViewProps {
  result: ScenarioResult;
}

export function ScenarioView({ result }: ScenarioViewProps) {
  const { resolved, channels, baseline, defaultOptimiser, scenario } = result;

  // Mock data for charts - in production this would come from the API responses
  const chartData = channels.used.map((channel) => ({
    channel,
    current: Math.random() * 100000,
    default: Math.random() * 100000,
    scenario: Math.random() * 100000,
  }));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Scenario Results</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {resolved.startDate}
              </div>
              <div className="text-sm text-gray-600">Start Date</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {resolved.endDate}
              </div>
              <div className="text-sm text-gray-600">End Date</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {channels.used.length}
              </div>
              <div className="text-sm text-gray-600">Channels Used</div>
            </div>
          </div>

          <Tabs defaultValue="table" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="table">Table View</TabsTrigger>
              <TabsTrigger value="chart">Chart View</TabsTrigger>
            </TabsList>
            
            <TabsContent value="table" className="mt-6">
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Channel</TableHead>
                      <TableHead>Current Budget</TableHead>
                      <TableHead>Default Optimised</TableHead>
                      <TableHead>Scenario</TableHead>
                      <TableHead>Change</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {channels.used.map((channel) => (
                      <TableRow key={channel}>
                        <TableCell className="font-medium">{channel}</TableCell>
                        <TableCell>€{(Math.random() * 100000).toLocaleString()}</TableCell>
                        <TableCell>€{(Math.random() * 100000).toLocaleString()}</TableCell>
                        <TableCell>€{(Math.random() * 100000).toLocaleString()}</TableCell>
                        <TableCell className={Math.random() > 0.5 ? "text-green-600" : "text-red-600"}>
                          {Math.random() > 0.5 ? "+" : "-"}{Math.floor(Math.random() * 50)}%
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
            
            <TabsContent value="chart" className="mt-6">
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="channel" />
                    <YAxis />
                    <Tooltip formatter={(value) => `€${value.toLocaleString()}`} />
                    <Legend />
                    <Bar dataKey="current" fill="#3b82f6" name="Current" />
                    <Bar dataKey="default" fill="#10b981" name="Default Optimised" />
                    <Bar dataKey="scenario" fill="#8b5cf6" name="Scenario" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Available Channels</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {channels.available.map((channel) => (
                <div
                  key={channel}
                  className={`p-2 rounded ${
                    channels.used.includes(channel)
                      ? "bg-green-100 text-green-800"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {channel}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>API Response Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div>
                <span className="font-medium">Baseline:</span> {baseline ? "Loaded" : "Not available"}
              </div>
              <div>
                <span className="font-medium">Default Optimiser:</span> {defaultOptimiser ? "Loaded" : "Not available"}
              </div>
              <div>
                <span className="font-medium">Scenario:</span> {scenario ? "Loaded" : "Not available"}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
