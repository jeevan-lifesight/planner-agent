"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Send, Bot, User } from "lucide-react";
import type { ScenarioIntent, Clarification } from "@/lib/types";

interface Message {
  id: string;
  text: string;
  sender: "user" | "bot";
  timestamp: Date;
  clarifications?: Clarification[];
  suggestions?: string[];
  isError?: boolean;
}

interface ChatPaneProps {
  onScenarioApply: (intent: ScenarioIntent) => Promise<void>;
  clarifications: Clarification[];
  setClarifications: (clarifications: Clarification[]) => void;
  isLoading: boolean;
}

export function ChatPane({ onScenarioApply, setClarifications, isLoading }: ChatPaneProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      text: "Hello! I can help you create forecasting scenarios. Here are some examples you can try:",
      sender: "bot",
      timestamp: new Date(),
      suggestions: [
        "Conservative Q3 2024 €150k; exclude Outbrain",
        "Last two months aggressive €250k; focus Google + FB",
        "Moderate quarter 2 2024 €100k",
        "Custom period from 2024-01-01 to 2024-03-31 with €75k budget"
      ]
    },
  ]);
  const [inputText, setInputText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputText.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputText,
      sender: "user",
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText("");

    try {
      const response = await fetch("/api/nl/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: inputText }),
      });

      const data = await response.json();

      if (data.intent) {
        // Apply the scenario
        await onScenarioApply(data.intent);
        
        const botMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: "Great! I've processed your request and applied the scenario. Check the results panel for details!",
          sender: "bot",
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, botMessage]);
      } else if (data.clarifications) {
        setClarifications(data.clarifications);
        
        // Create helpful clarification messages with better context
        const clarificationMessages = data.clarifications.map((clarification: Clarification, index: number) => {
          let helpText = "";
          let suggestions: string[] = [];
          
          // Check if this is an error message (indicates incorrect input)
          const isError = clarification.question.includes("not valid") || 
                         clarification.question.includes("invalid") || 
                         clarification.question.includes("seems unusual") ||
                         clarification.question.includes("Please confirm");
          
          switch (clarification.fieldPath) {
            case "mmmRequestId":
              helpText = isError 
                ? "The MMM Request ID you provided seems incorrect. Let me help you fix this."
                : "I need to know which MMM Request ID to use for this scenario.";
              suggestions = ["Use default ID", "Enter custom ID"];
              break;
            case "riskProfile":
              helpText = isError
                ? "The risk profile you specified isn't valid. Here are the correct options:"
                : "What risk profile would you like to use?";
              suggestions = ["aggressive", "moderate", "conservative", "manual"];
              break;
            case "totalBudget":
              if (isError) {
                helpText = "There seems to be an issue with the budget amount. Let me help you fix this.";
              } else if (clarification.currentBudget) {
                helpText = `I can see your current budget is €${clarification.currentBudget.toLocaleString()}. What budget would you like to use?`;
                suggestions = [
                  `Current (€${clarification.currentBudget.toLocaleString()})`,
                  `Current - 10% (€${(clarification.currentBudget * 0.9).toLocaleString()})`,
                  `Current + 10% (€${(clarification.currentBudget * 1.1).toLocaleString()})`,
                  "Custom amount"
                ];
              } else {
                helpText = "What's your total budget for this scenario?";
                suggestions = ["€100k", "€250k", "€500k", "€1M"];
              }
              break;
            case "basePeriod.anchor":
              helpText = isError
                ? "The time period anchor you specified isn't valid. Here are the correct options:"
                : "When should this period start?";
              suggestions = ["recent", "same period last year", "calendar", "custom"];
              break;
            case "basePeriod.kind":
              if (clarification.question.includes("last year")) {
                helpText = isError
                  ? "The period you specified isn't valid. Here are the correct options:"
                  : "What period would you like to analyze from last year?";
                suggestions = ["November", "Q4", "December", "October"];
              } else {
                helpText = isError
                  ? "The duration you specified isn't valid. Here are the correct options:"
                  : "How long should this period be?";
                suggestions = ["month", "quarter", "six months", "year"];
              }
              break;
            case "basePeriod.quarter":
              helpText = isError
                ? "The quarter you specified isn't valid. Please choose from:"
                : "Which quarter?";
              suggestions = ["Q1", "Q2", "Q3", "Q4"];
              break;
            case "basePeriod.year":
              helpText = isError
                ? "The year you specified seems invalid. Please provide a valid year:"
                : "Which year?";
              suggestions = ["2024", "2025"];
              break;
            default:
              helpText = clarification.question;
          }
          
          return {
            id: `clarification-${index}`,
            text: helpText,
            sender: "bot" as const,
            timestamp: new Date(),
            clarifications: [clarification],
            suggestions,
            isError,
          };
        });
        
        setMessages(prev => [...prev, ...clarificationMessages]);
      }
    } catch (error) {
      console.error("Error processing message:", error);
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: "Sorry, I encountered an error processing your request. Please try again.",
        sender: "bot",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, botMessage]);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInputText(suggestion);
  };

  const handleQuickResponse = (clarification: Clarification, value: string | number) => {
    // Create a user message with the quick response
    const userMessage: Message = {
      id: Date.now().toString(),
      text: `I choose: ${value}`,
      sender: "user",
      timestamp: new Date(),
    };
    
    setMessages(prev => [...prev, userMessage]);
    
    // Process this as a clarification response
    setTimeout(() => {
      handleSendMessage();
    }, 100);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <Card className="h-[600px] flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bot className="h-5 w-5" />
          Scenario Chat
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col">
        <div className="flex-1 overflow-y-auto space-y-4 mb-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`flex items-start gap-2 max-w-[80%] ${
                  message.sender === "user" ? "flex-row-reverse" : "flex-row"
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    message.sender === "user"
                      ? "bg-blue-500 text-white"
                      : "bg-gray-200 text-gray-700"
                  }`}
                >
                  {message.sender === "user" ? (
                    <User className="h-4 w-4" />
                  ) : (
                    <Bot className="h-4 w-4" />
                  )}
                </div>
                <div
                  className={`px-4 py-2 rounded-lg ${
                    message.sender === "user"
                      ? "bg-blue-500 text-white"
                      : "bg-gray-100 text-gray-900"
                  }`}
                >
                  <div>{message.text}</div>
                  
                  {/* Show suggestions */}
                  {message.suggestions && message.suggestions.length > 0 && (
                    <div className="mt-2 space-y-1">
                      <p className="text-xs text-gray-600">Try saying:</p>
                      {message.suggestions.map((suggestion, index) => (
                        <Button
                          key={index}
                          variant="outline"
                          size="sm"
                          className="text-xs h-6 px-2 mr-1 mb-1"
                          onClick={() => handleSuggestionClick(suggestion)}
                        >
                          {suggestion}
                        </Button>
                      ))}
                    </div>
                  )}
                  
                  {/* Show clarification options */}
                  {message.clarifications && message.clarifications.length > 0 && (
                    <div className="mt-2 space-y-2">
                      <p className="text-xs text-gray-600">Quick response:</p>
                      {message.clarifications.map((clarification, index) => {
                        if (clarification.kind === "select" && clarification.options) {
                          return (
                            <div key={index} className="flex flex-wrap gap-1">
                              {clarification.options.map((option) => (
                                <Button
                                  key={option}
                                  variant="outline"
                                  size="sm"
                                  className="text-xs h-6 px-2"
                                  onClick={() => handleQuickResponse(clarification, option)}
                                >
                                  {option}
                                </Button>
                              ))}
                            </div>
                          );
                        }
                        
                        if (clarification.kind === "budget_select" && clarification.currentBudget) {
                          return (
                            <div key={index} className="space-y-2">
                              <div className="flex flex-wrap gap-1">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-xs h-6 px-2"
                                  onClick={() => handleQuickResponse(clarification, clarification.currentBudget!)}
                                >
                                  Current (€{clarification.currentBudget.toLocaleString()})
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-xs h-6 px-2"
                                  onClick={() => handleQuickResponse(clarification, clarification.currentBudget! * 0.9)}
                                >
                                  Current - 10% (€{(clarification.currentBudget * 0.9).toLocaleString()})
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-xs h-6 px-2"
                                  onClick={() => handleQuickResponse(clarification, clarification.currentBudget! * 1.1)}
                                >
                                  Current + 10% (€{(clarification.currentBudget * 1.1).toLocaleString()})
                                </Button>
                              </div>
                              <p className="text-xs text-gray-500">
                                Or type a custom amount in the chat
                              </p>
                            </div>
                          );
                        }
                        
                        if (clarification.kind === "budget_select" && !clarification.currentBudget) {
                          return (
                            <div key={index} className="flex flex-wrap gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-xs h-6 px-2"
                                onClick={() => handleQuickResponse(clarification, 100000)}
                              >
                                €100k
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-xs h-6 px-2"
                                onClick={() => handleQuickResponse(clarification, 250000)}
                              >
                                €250k
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-xs h-6 px-2"
                                onClick={() => handleQuickResponse(clarification, 500000)}
                              >
                                €500k
                              </Button>
                            </div>
                          );
                        }
                        
                        return null;
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
        
        <div className="flex gap-2">
          <Input
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your scenario request or answer questions..."
            disabled={isLoading}
            className="flex-1"
          />
          <Button
            onClick={handleSendMessage}
            disabled={!inputText.trim() || isLoading}
            size="icon"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
