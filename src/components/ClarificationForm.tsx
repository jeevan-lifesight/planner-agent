"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import type { ScenarioIntent, Clarification } from "@/lib/types";

interface ClarificationFormProps {
  clarifications: Clarification[];
  intent: ScenarioIntent;
  setIntent: (intent: ScenarioIntent) => void;
  setClarifications: (clarifications: Clarification[]) => void;
  onApply: () => Promise<void>;
  onRevalidate?: (intent: ScenarioIntent) => Promise<void>;
  isLoading: boolean;
}

export function ClarificationForm({
  clarifications,
  intent,
  setIntent,
  setClarifications,
  onApply,
  onRevalidate,
  isLoading,
}: ClarificationFormProps) {
  const [manualBudgetInputs, setManualBudgetInputs] = useState<Record<string, string>>({});

  const handleQuickResponse = async (clarification: Clarification, value: string | number) => {
    // Update intent based on field path
    const pathParts = clarification.fieldPath.split(".");
    const newIntent = { ...intent };
    
    if (pathParts.length === 1) {
      (newIntent as Record<string, unknown>)[pathParts[0]] = value;
    } else if (pathParts.length === 2) {
      const parentKey = pathParts[0] as keyof ScenarioIntent;
      const childKey = pathParts[1];
      
      // Ensure the parent object exists and is an object
      if (!newIntent[parentKey] || typeof newIntent[parentKey] !== 'object') {
        (newIntent as Record<string, unknown>)[parentKey] = {};
      }
      
      const parent = (newIntent as Record<string, unknown>)[parentKey] as Record<string, unknown>;
      parent[childKey] = value;
    }
    
    setIntent(newIntent);
    
    // Remove this clarification
    const remainingClarifications = clarifications.filter(c => c !== clarification);
    setClarifications(remainingClarifications);
    
    // If we just completed basePeriod information and still need budget, trigger re-validation
    if (clarification.fieldPath.startsWith("basePeriod") && 
        !newIntent.totalBudget && 
        newIntent.basePeriod?.kind && 
        newIntent.basePeriod?.anchor &&
        onRevalidate) {
      try {
        await onRevalidate(newIntent);
      } catch (error) {
        console.warn('Error re-validating after basePeriod update:', error);
      }
    }
  };

  const handleBudgetOptionSelect = (clarification: Clarification, option: string) => {
    const currentBudget = clarification.currentBudget || 0;
    let budgetValue: number;
    
    switch (option) {
      case 'current':
        budgetValue = currentBudget;
        break;
      case 'current-10':
        budgetValue = currentBudget * 0.9;
        break;
      case 'current+10':
        budgetValue = currentBudget * 1.1;
        break;
      default:
        budgetValue = currentBudget;
    }
    
    handleQuickResponse(clarification, budgetValue);
  };

  const handleManualBudgetSubmit = (clarification: Clarification) => {
    const inputValue = manualBudgetInputs[clarification.fieldPath];
    if (inputValue) {
      const budgetValue = parseFloat(inputValue);
      if (!isNaN(budgetValue) && budgetValue > 0) {
        handleQuickResponse(clarification, budgetValue);
        // Clear the input
        setManualBudgetInputs(prev => ({ ...prev, [clarification.fieldPath]: '' }));
      }
    }
  };

  const handleManualBudgetInputChange = (fieldPath: string, value: string) => {
    setManualBudgetInputs(prev => ({ ...prev, [fieldPath]: value }));
  };

  const handleSubmit = async () => {
    await onApply();
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Quick Responses</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600 mb-4">
            You can also respond to these questions in the chat above using natural language.
          </p>
          
          {clarifications.map((clarification, index) => (
            <div key={index} className="mb-4 p-3 border rounded-lg">
              <p className="font-medium mb-2">{clarification.question}</p>
              
              {clarification.kind === "select" && clarification.options && (
                <div className="flex flex-wrap gap-2">
                  {clarification.options.map((option) => (
                    <Button
                      key={option}
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickResponse(clarification, option)}
                    >
                      {option}
                    </Button>
                  ))}
                </div>
              )}
              
              {clarification.kind === "number" && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickResponse(clarification, 100000)}
                  >
                    €100k
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickResponse(clarification, 250000)}
                  >
                    €250k
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickResponse(clarification, 500000)}
                  >
                    €500k
                  </Button>
                </div>
              )}
              
              {clarification.kind === "budget_select" && clarification.currentBudget && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleBudgetOptionSelect(clarification, 'current')}
                    >
                      Current Budget (€{clarification.currentBudget.toLocaleString()})
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleBudgetOptionSelect(clarification, 'current-10')}
                    >
                      Current - 10% (€{(clarification.currentBudget * 0.9).toLocaleString()})
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleBudgetOptionSelect(clarification, 'current+10')}
                    >
                      Current + 10% (€{(clarification.currentBudget * 1.1).toLocaleString()})
                    </Button>
                  </div>
                  
                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <Label htmlFor={`manual-budget-${clarification.fieldPath}`} className="text-sm">
                        Or enter a custom amount:
                      </Label>
                      <Input
                        id={`manual-budget-${clarification.fieldPath}`}
                        type="number"
                        placeholder="Enter budget amount"
                        value={manualBudgetInputs[clarification.fieldPath] || ''}
                        onChange={(e) => handleManualBudgetInputChange(clarification.fieldPath, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleManualBudgetSubmit(clarification);
                          }
                        }}
                      />
                    </div>
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => handleManualBudgetSubmit(clarification)}
                      disabled={!manualBudgetInputs[clarification.fieldPath]}
                    >
                      Apply
                    </Button>
                  </div>
                </div>
              )}
              
              {clarification.kind === "budget_select" && !clarification.currentBudget && (
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickResponse(clarification, 100000)}
                    >
                      €100k
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickResponse(clarification, 250000)}
                    >
                      €250k
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickResponse(clarification, 500000)}
                    >
                      €500k
                    </Button>
                  </div>
                  
                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <Label htmlFor={`manual-budget-${clarification.fieldPath}`} className="text-sm">
                        Or enter a custom amount:
                      </Label>
                      <Input
                        id={`manual-budget-${clarification.fieldPath}`}
                        type="number"
                        placeholder="Enter budget amount"
                        value={manualBudgetInputs[clarification.fieldPath] || ''}
                        onChange={(e) => handleManualBudgetInputChange(clarification.fieldPath, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleManualBudgetSubmit(clarification);
                          }
                        }}
                      />
                    </div>
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => handleManualBudgetSubmit(clarification)}
                      disabled={!manualBudgetInputs[clarification.fieldPath]}
                    >
                      Apply
                    </Button>
                  </div>
                </div>
              )}
              
              {clarification.kind === "text" && (
                <div className="text-sm text-gray-500">
                  Please respond in the chat above with your answer.
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {clarifications.length === 0 && (
        <Button
          onClick={handleSubmit}
          disabled={isLoading}
          className="w-full"
        >
          {isLoading ? "Processing..." : "Apply Scenario"}
        </Button>
      )}
    </div>
  );
}
