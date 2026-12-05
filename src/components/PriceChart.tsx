
"use client";

import { useEffect, useId, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface PricePoint {
  timestamp: number;
  price: number;
}

const periods = [
  { label: "24H", days: "1" },
  { label: "7D", days: "7" },
  { label: "30D", days: "30" },
  { label: "90D", days: "90" },
  { label: "1Y", days: "365" },
];

export default function PriceChart({ id }: { id: string }) {
  const [days, setDays] = useState("7");
  const [data, setData] = useState<PricePoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const gradientId = useId();

  useEffect(() => {
    const controller = new AbortController();

    async function loadHistory() {
      setLoading(true);
      setError("");
      setData([]);

      try {
        const response = await fetch(
          `/api/stocks/${encodeURIComponent(id)}/history?days=${days}`,
          { signal: controller.signal }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error("Failed to load history");
        }

        if (!controller.signal.aborted) {
          setData(result.data);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError("Unable to load price history.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadHistory();

    return () => controller.abort();
  }, [id, days]);

  const first = data[0]?.price;
  const last = data[data.length - 1]?.price;

  const change =
    first > 0 && last != null
      ? ((last - first) / first) * 100
      : 0;

  const color = change >= 0 ? "#10b981" : "#ef4444";

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">
            Price History
          </h2>

          {!loading && !error && data.length > 1 && (
            <p style={{ color }} className="text-sm">
              {change >= 0 ? "+" : ""}
              {change.toFixed(2)}% in selected period
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {periods.map((period) => (
            <button
              key={period.days}
              onClick={() => setDays(period.days)}
              className={`rounded-lg px-3 py-2 text-xs font-medium ${
                days === period.days
                  ? "bg-emerald-500/20 text-emerald-400"
                  : "bg-slate-800 text-slate-400"
              }`}
            >
              {period.label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[350px] w-full">
        {loading ? (
          <div className="flex h-full items-center justify-center text-slate-400">
            Loading price history...
          </div>
        ) : error || data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-slate-400">
            {error || "No historical data available."}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient
                  id={gradientId}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="5%"
                    stopColor={color}
                    stopOpacity={0.3}
                  />
                  <stop
                    offset="95%"
                    stopColor={color}
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke="#1e293b"
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="timestamp"
                type="number"
                domain={["dataMin", "dataMax"]}
                tickFormatter={(value) =>
                  days === "1"
                    ? new Date(value).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : new Date(value).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                      })
                }
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                minTickGap={40}
              />

              <YAxis
                domain={["auto", "auto"]}
                tickFormatter={(value) => `$${value}`}
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                contentStyle={{
                  backgroundColor: "#111827",
                  border: "1px solid #334155",
                  borderRadius: "12px",
                  color: "#ffffff",
                }}
                labelFormatter={(value) =>
                  new Date(Number(value)).toLocaleString()
                }
                formatter={(value) => [
                  `$${Number(value).toFixed(2)}`,
                  "Price",
                ]}
              />

              <Area
                type="linear"
                dataKey="price"
                stroke={color}
                strokeWidth={2}
                fill={`url(#${gradientId})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
