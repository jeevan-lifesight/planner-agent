import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

import type { RiskProfile } from "./types";

export function riskBands(profile: RiskProfile) {
  if (profile === "aggressive") return { low: 0.01, high: 4.99 };
  if (profile === "moderate") return { low: 0.50, high: 2.00 };
  if (profile === "conservative") return { low: 0.75, high: 1.50 };
  return null; // manual
}

export function channelKeyFor(fieldName: string, env = process.env): string {
  const table = JSON.parse(env.CHANNEL_KEY_OVERRIDES_JSON ?? "{}");
  if (table[fieldName]) return table[fieldName];
  if ((env.CHANNEL_KEY_STRATEGY ?? "auto") === "passthrough") return fieldName;
  
  // auto normalize
  const base = fieldName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return base.endsWith("_spend") ? base : `${base}_spend`;
}

export function fuzzyChoose(mentioned: string[], candidates: string[]): { chosen: string[]; unknown: string[] } {
  // naive normalization + alias expansion + simple similarity (startsWith/includes)
  const aliases: Record<string, string[]> = {
    meta: ["facebook", "instagram", "meta"],
    fb: ["facebook", "meta"],
    google: ["google", "search"],
    bing: ["microsoft", "bing"],
    tiktok: ["tiktok", "tt"],
  };
  
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "").trim();
  const set = new Set<string>();
  const unknown: string[] = [];
  const candNorm = candidates.map(c => ({ raw: c, n: norm(c) }));

  for (const m of mentioned) {
    const tries = [m, ...(aliases[norm(m)] ?? [])].map(norm);
    const hit = candNorm.find(c => tries.some(t => c.n.includes(t) || t.includes(c.n)));
    if (hit) set.add(hit.raw);
    else unknown.push(m);
  }
  
  return { chosen: [...set], unknown };
}

/**
 * Extracts the current budget from the /mmm/budgetOptimiser-default API response.
 * 
 * Response structure:
 * {
 *   data: {
 *     dateRangeToResponseMap: {
 *       "2024-08-01_2024-08-31": {
 *         mmmBudgetOptimisationResponseList: [
 *           {
 *             platformName: "All Platforms",
 *             currentBudgetData: { spend: 140172, ... }
 *           }
 *         ]
 *       },
 *       "aggregated_aggregated": { ... }
 *     }
 *   }
 * }
 * 
 * @param response - The response from getCurrentBudget() or getBudgetOptimiserDefault()
 * @returns The current budget amount (spend from "All Platforms"), or 0 if not found
 */
export function extractCurrentBudget(response: any): number {
  if (!response || typeof response !== 'object') {
    return 0;
  }

  // Check for the new response structure with dateRangeToResponseMap
  const dateRangeMap = response?.data?.dateRangeToResponseMap;
  if (dateRangeMap) {
    // Try to find the date range key first (e.g., "2024-08-01_2024-08-31")
    // If not found, use "aggregated_aggregated"
    const dateRangeKey = Object.keys(dateRangeMap).find(key => 
      key !== "aggregated_aggregated" && key.includes("_")
    ) || "aggregated_aggregated";
    
    const responseData = dateRangeMap[dateRangeKey];
    const responseList = responseData?.mmmBudgetOptimisationResponseList;
    
    if (Array.isArray(responseList)) {
      // Find "All Platforms" entry
      const allPlatforms = responseList.find(
        (item: any) => item?.platformName === "All Platforms"
      );
      
      if (allPlatforms?.currentBudgetData?.spend !== undefined) {
        return Number(allPlatforms.currentBudgetData.spend) || 0;
      }
    }
  }
  
  // Fallback: Try old structure if new structure not found
  // Check if mmmBudgetOptimisationResponseList is at root level
  if (response.mmmBudgetOptimisationResponseList) {
    const allPlatforms = response.mmmBudgetOptimisationResponseList.find(
      (item: any) => item?.platformName === "All Platforms"
    );
    if (allPlatforms?.currentBudgetData?.spend !== undefined) {
      return Number(allPlatforms.currentBudgetData.spend) || 0;
    }
  }
  
  // Final fallback: try direct properties
  return Number(response.totalBudget || response.total || response.budget || 0);
}
