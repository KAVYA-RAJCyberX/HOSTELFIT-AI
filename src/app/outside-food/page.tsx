"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Info,
  Search,
  Sparkles,
  Store,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { OUTSIDE_FOOD_CATALOG } from "@/lib/demo-data";

export default function OutsideFoodPage() {
  const { user, preferences } = useApp();

  const [search, setSearch] = useState("");
  const [dietFilter, setDietFilter] = useState<
    "all" | "vegetarian" | "non-vegetarian" | "vegan"
  >("all");
  const [channelFilter, setChannelFilter] = useState<
    "all" | "restaurant" | "street_food" | "delivery" | "campus_canteen"
  >("all");
  const [maxBudget, setMaxBudget] = useState<number>(
    Math.max(80, preferences.dailyFoodBudgetInr)
  );

  const filtered = useMemo(() => {
    return OUTSIDE_FOOD_CATALOG.filter((item) => {
      if (dietFilter !== "all" && item.dietType !== dietFilter) return false;
      if (channelFilter !== "all" && item.outsideChannel !== channelFilter)
        return false;
      if (item.estimatedPriceInr > maxBudget) return false;
      if (
        search.trim() &&
        !item.name.toLowerCase().includes(search.toLowerCase()) &&
        !item.ingredients.some((i) =>
          i.toLowerCase().includes(search.toLowerCase())
        )
      ) {
        return false;
      }
      return true;
    });
  }, [dietFilter, channelFilter, maxBudget, search]);

  return (
    <AppShell
      title="Eat Smart Outside"
      subtitle="Budget-friendly, nutritious choices for canteens, street stalls, restaurants & delivery"
    >
      <div className="space-y-6">
        {/* General Recommendation Transparency Banner */}
        <div className="p-4 rounded-3xl bg-[#F3F1EA] border border-[#E4E2D8] flex items-start gap-3 text-xs sm:text-sm text-[#5E6B63]">
          <Info className="w-4 h-4 text-[#4E7A5B] shrink-0 mt-0.5" />
          <div>
            <strong className="text-[#1F2923]">
              General Nutrition Recommendations:
            </strong>{" "}
            Live local restaurant availability is not connected, so these are
            general, widely available Indian student meal recommendations with
            approximate campus prices and verified ICMR-NIN / standard estimates.
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-3xl border border-[#E4E2D8] p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#5E6B63] absolute left-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search idli, paneer, dal, sprouts..."
                className="w-full pl-10 pr-3.5 py-2 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
              />
            </div>

            <select
              value={dietFilter}
              onChange={(e) =>
                setDietFilter(e.target.value as typeof dietFilter)
              }
              aria-label="Filter by diet"
              className="px-3.5 py-2 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
            >
              <option value="all">All Diets</option>
              <option value="vegetarian">Vegetarian</option>
              <option value="vegan">Vegan</option>
              <option value="non-vegetarian">Non-Vegetarian</option>
            </select>

            <select
              value={channelFilter}
              onChange={(e) =>
                setChannelFilter(e.target.value as typeof channelFilter)
              }
              aria-label="Filter by channel"
              className="px-3.5 py-2 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
            >
              <option value="all">All Channels</option>
              <option value="campus_canteen">Campus Canteen</option>
              <option value="street_food">Street Food</option>
              <option value="restaurant">Local Restaurant</option>
              <option value="delivery">Food Delivery</option>
            </select>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xs font-medium text-[#5E6B63] whitespace-nowrap">
              Max Price: <strong className="text-[#1F2923]">₹{maxBudget}</strong>
            </span>
            <input
              type="range"
              min={35}
              max={250}
              step={5}
              value={maxBudget}
              onChange={(e) => setMaxBudget(Number(e.target.value))}
              className="w-full accent-[#4E7A5B]"
            />
          </div>
        </div>

        {/* Cards */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-10 text-center">
            <Store className="w-8 h-8 text-[#5E6B63] mx-auto mb-2" />
            <p className="text-sm font-medium">No matching outside options</p>
            <p className="text-xs text-[#5E6B63] mt-1">
              Try increasing the price slider or clearing filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((item) => {
              const userAllergenMatch = item.allergens.filter((a) =>
                user.allergies.some((ua) =>
                  a.toLowerCase().includes(ua.toLowerCase())
                )
              );

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-3xl border border-[#E4E2D8] p-5 shadow-[0_2px_12px_rgba(31,41,35,0.03)] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#E7F0EA] text-[#3E6449] text-[11px] font-medium capitalize">
                          {item.dietType}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F3F1EA] text-[#5E6B63] text-[11px] capitalize">
                          {item.outsideChannel?.replace("_", " ") || "General"}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#FAF9F5] border border-[#E4E2D8] text-[10px] text-[#5E6B63]">
                          General recommendation
                        </span>
                      </div>
                      <h2 className="text-base font-semibold">{item.name}</h2>
                    </div>

                    <span className="px-3 py-1 rounded-2xl bg-[#FDF3E7] text-[#9A5B1A] text-xs font-semibold tabular-nums shrink-0">
                      ~₹{item.estimatedPriceInr}
                    </span>
                  </div>

                  <p className="text-xs text-[#5E6B63]">{item.nutritionSummary}</p>

                  {item.verifiedNutrition && (
                    <div className="p-2.5 rounded-2xl bg-[#FAF9F5] border border-[#E4E2D8]/80 text-[11px] text-[#5E6B63] flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-[#4E7A5B] shrink-0" />
                      <span>
                        ~{item.verifiedNutrition.caloriesApprox} kcal ·{" "}
                        {item.verifiedNutrition.proteinG}g protein ·{" "}
                        {item.verifiedNutrition.carbsG}g carbs ·{" "}
                        {item.verifiedNutrition.fiberG}g fiber (
                        {item.verifiedNutrition.sourceLabel})
                      </span>
                    </div>
                  )}

                  {/* Ingredients */}
                  <div>
                    <span className="text-[11px] font-semibold text-[#1F2923] block mb-1">
                      Typical Ingredients:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {item.ingredients.map((ing) => (
                        <span
                          key={ing}
                          className="px-2.5 py-0.5 rounded-full bg-[#FAF9F5] border border-[#E4E2D8] text-[11px] text-[#5E6B63]"
                        >
                          {ing}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Allergens */}
                  {item.allergens.length > 0 && (
                    <div
                      className={`p-2.5 rounded-2xl text-xs flex items-center gap-2 ${
                        userAllergenMatch.length > 0
                          ? "bg-red-50 border border-red-200 text-red-700"
                          : "bg-[#FDF3E7]/70 text-[#9A5B1A]"
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Allergens: {item.allergens.join(", ")}
                        {userAllergenMatch.length > 0
                          ? " — matches your allergy profile!"
                          : ""}
                      </span>
                    </div>
                  )}

                  {/* Substitutions */}
                  <div className="pt-2 border-t border-[#E4E2D8] flex items-start gap-2 text-xs text-[#5E6B63]">
                    <ArrowLeftRight className="w-3.5 h-3.5 text-[#4E7A5B] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#1F2923]">Smart swaps:</strong>{" "}
                      {item.substitutions.join(" · ")}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
