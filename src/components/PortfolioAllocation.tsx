
"use client";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import type { AllocationItem } from "@/types/portfolio";

const COLORS = [
  "#10b981",
  "#3b82f6",
  "#8b5cf6",
  "#f59e0b",
  "#ec4899",
  "#06b6d4",
  "#ef4444",
  "#84cc16",
];

export default function PortfolioAllocation({
  allocation,
}: {
  allocation: AllocationItem[];
}) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-[#111827] p-6">
      <h2 className="text-xl font-semibold">
        Portfolio Allocation
      </h2>

      <p className="mt-1 text-sm text-slate-400">
        Distribution of priced assets
      </p>

      {allocation.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-slate-400">
          No priced holdings to display.
        </div>
      ) : (
        <>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={allocation}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={70}
                  outerRadius={105}
                  paddingAngle={2}
                  stroke="none"
                  isAnimationActive={false}
                >
                  {allocation.map((asset, index) => (
                    <Cell
                      key={`${asset.symbol}-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>

                <Tooltip
                  contentStyle={{
                    backgroundColor: "#111827",
                    border: "1px solid #334155",
                    borderRadius: "12px",
                  }}
                  itemStyle={{ color: "#ffffff" }}
                  formatter={(value) =>
                    `$${Number(value).toFixed(2)}`
                  }
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-3">
            {allocation.map((asset, index) => (
              <div
                key={`${asset.symbol}-${index}`}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{
                      backgroundColor:
                        COLORS[index % COLORS.length],
                    }}
                  />

                  <span className="text-sm text-slate-300">
                    {asset.name}
                  </span>
                </div>

                <span className="text-sm font-medium">
                  {asset.percentage.toFixed(2)}%
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
