
"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  ShieldAlert,
  AlertTriangle,
  Info,
  RefreshCw,
  ExternalLink,
  Loader2,
} from "lucide-react";

import type {
  TokenRiskData,
} from "@/types/tokenRisk";

interface Props {
  id: string;
}

const severityStyles = {
  high: {
    border: "border-red-500/20",
    background: "bg-red-500/5",
    text: "text-red-400",
  },

  medium: {
    border: "border-amber-500/20",
    background: "bg-amber-500/5",
    text: "text-amber-400",
  },

  info: {
    border: "border-blue-500/20",
    background: "bg-blue-500/5",
    text: "text-blue-400",
  },
};

export default function TokenRiskIntelligence({
  id,
}: Props) {
  const [data, setData] =
    useState<TokenRiskData | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [filter, setFilter] =
    useState<"all" | "high" | "medium" | "info">(
      "all"
    );

  useEffect(() => {
    const controller = new AbortController();

    async function fetchRisk() {
      setLoading(true);
      setError("");
      setData(null);

      try {
        const response = await fetch(
          `/api/stocks/${encodeURIComponent(id)}/risk`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.error ||
              "Unable to inspect token risk"
          );
        }

        if (!controller.signal.aborted) {
          setData(result.data);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Token inspection failed"
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchRisk();

    return () => controller.abort();
  }, [id, refreshKey]);

  const severityOrder = {
    high: 0,
    medium: 1,
    info: 2,
  };

  const filteredRisks = data
    ? [...data.risks]
        .filter(
          (risk) =>
            filter === "all" ||
            risk.severity === filter
        )
        .sort(
          (a, b) =>
            severityOrder[a.severity] -
            severityOrder[b.severity]
        )
    : [];

  return (
    <section className="mt-8 space-y-6 rounded-2xl border border-slate-800 bg-slate-900/50 p-5 sm:p-6">

      {/* Header */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <div className="flex items-center gap-3">

            <ShieldAlert
              size={24}
              className="text-emerald-400"
            />

            <h2 className="text-xl font-semibold text-white">
              Token Authority Intelligence
            </h2>

          </div>

          <p className="mt-2 text-sm text-slate-400">
            On-chain token authorities and
            extension analysis
          </p>
        </div>

        <button
          onClick={() =>
            setRefreshKey((value) => value + 1)
          }
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={
              loading ? "animate-spin" : ""
            }
          />

          Refresh
        </button>

      </div>

      {/* Loading */}

      {loading && (
        <div className="flex items-center justify-center gap-3 py-12 text-slate-400">
          <Loader2 className="animate-spin" />
          Inspecting on-chain mint...
        </div>
      )}

      {/* Error */}

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {data && !loading && (
        <>

          {/* Token overview */}

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">

            {[
              [
                "Token standard",
                data.tokenStandard,
              ],
              [
                "Decimals",
                String(data.decimals),
              ],
              [
                "Extensions",
                String(data.extensions.length),
              ],
              [
                "Authority flags",
                String(data.risks.length),
              ],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border border-slate-800 bg-slate-950/50 p-4"
              >
                <p className="text-xs text-slate-400">
                  {label}
                </p>

                <p className="mt-2 text-lg font-semibold text-white">
                  {value}
                </p>
              </div>
            ))}

          </div>

          {/* Risk summary */}

          <div className="grid grid-cols-3 gap-3">

            {[
              {
                label: "High",
                value: data.riskSummary.high,
                color: "text-red-400",
                border: "border-red-500/20",
              },
              {
                label: "Medium",
                value: data.riskSummary.medium,
                color: "text-amber-400",
                border: "border-amber-500/20",
              },
              {
                label: "Info",
                value: data.riskSummary.info,
                color: "text-blue-400",
                border: "border-blue-500/20",
              },
            ].map((item) => (
              <div
                key={item.label}
                className={`rounded-xl border bg-slate-950/50 p-4 ${item.border}`}
              >
                <p className="text-xs text-slate-400">
                  {item.label}
                </p>

                <p className={`mt-2 text-3xl font-bold ${item.color}`}>
                  {item.value}
                </p>
              </div>
            ))}

          </div>

          {/* Filters */}

          <div className="flex flex-wrap gap-2">

            {(
              ["all", "high", "medium", "info"] as const
            ).map((item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`rounded-lg px-4 py-2 text-xs font-medium capitalize transition ${
                  filter === item
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                {item}
              </button>
            ))}

          </div>

          {/* Risk cards */}

          <div className="grid gap-3 lg:grid-cols-2">

            {filteredRisks.map((risk, index) => {
              const style =
                severityStyles[risk.severity];

              return (
                <div
                  key={`${risk.type}-${index}`}
                  className={`rounded-xl border p-4 ${style.border} ${style.background}`}
                >

                  <div className="flex items-start gap-3">

                    {risk.severity === "info" ? (
                      <Info
                        size={19}
                        className={`shrink-0 ${style.text}`}
                      />
                    ) : (
                      <AlertTriangle
                        size={19}
                        className={`shrink-0 ${style.text}`}
                      />
                    )}

                    <div className="min-w-0">

                      <div className="flex flex-wrap items-center gap-2">

                        <h3 className={`text-sm font-semibold ${style.text}`}>
                          {risk.title}
                        </h3>

                        <span className={`text-[10px] uppercase ${style.text}`}>
                          {risk.severity}
                        </span>

                      </div>

                      <p className="mt-2 text-xs leading-relaxed text-slate-400">
                        {risk.description}
                      </p>

                    </div>

                  </div>

                </div>
              );
            })}

          </div>

          {filteredRisks.length === 0 && (
            <p className="py-4 text-sm text-slate-400">
              No flags in this category.
            </p>
          )}

          {/* Authorities */}

          <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/50 p-4">

            <h3 className="font-semibold text-white">
              On-chain Authorities
            </h3>

            {[
              [
                "Mint authority",
                data.mintAuthority,
              ],
              [
                "Freeze authority",
                data.freezeAuthority,
              ],
            ].map(([label, address]) => (
              <div key={label}>

                <p className="text-xs text-slate-400">
                  {label}
                </p>

                {address ? (
                  <a
                    href={`https://solscan.io/account/${address}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 flex items-center gap-2 break-all font-mono text-xs text-emerald-400 hover:underline"
                  >
                    {address}

                    <ExternalLink
                      size={13}
                      className="shrink-0"
                    />
                  </a>
                ) : (
                  <p className="mt-1 text-sm text-slate-300">
                    None reported
                  </p>
                )}

              </div>
            ))}

          </div>

          {/* Raw extensions */}

          <details className="rounded-xl border border-slate-800 p-4">

            <summary className="cursor-pointer text-sm font-medium text-slate-300">
              View raw token extensions
              ({data.extensions.length})
            </summary>

            <pre className="mt-4 max-h-96 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-slate-950 p-4 text-xs text-slate-400">
              {JSON.stringify(
                data.extensions,
                null,
                2
              )}
            </pre>

          </details>

          {/* Disclaimer */}

          <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">

            <Info
              size={18}
              className="shrink-0 text-amber-400"
            />

            <p className="text-xs leading-relaxed text-slate-400">
              Authority flags describe on-chain
              capabilities, not evidence of malicious
              activity. Risk classifications are
              informational and do not constitute a
              security audit or guarantee of safety.
            </p>

          </div>

          {/* Attribution */}

          <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">

            <span>
              Powered by Solana · Helius RPC
            </span>

            <span>
              Inspected:{" "}
              {new Date(
                data.inspectedAt
              ).toLocaleString()}
            </span>

          </div>

        </>
      )}

    </section>
  );
}
