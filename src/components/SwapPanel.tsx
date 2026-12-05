
"use client";

import { useEffect, useRef, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";

import TransactionReview from "@/components/TransactionReview";
import {
  ArrowDown,
  ArrowLeftRight,
  RefreshCw,
  AlertTriangle,
  Info,
} from "lucide-react";

import WalletButton from "@/components/WalletButton";
import type { SwapQuote } from "@/types/swap";

interface SwapPanelProps {
  assetId: string;
  symbol: string;
}

export default function SwapPanel({
  assetId,
  symbol,
}: SwapPanelProps) {
  const { connected } = useWallet();

  const [amount, setAmount] = useState("10");
  const [quote, setQuote] = useState<SwapQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => requestRef.current?.abort();
  }, [assetId]);

  const validAmount =
    /^\d{1,7}(\.\d{1,6})?$/.test(amount) &&
    Number(amount) >= 0.1 &&
    Number(amount) <= 1000;

  const activeQuote =
    quote?.assetId === assetId &&
      quote.inputAmount === amount
      ? quote
      : null;

  function updateAmount(value: string) {
    requestRef.current?.abort();

    setAmount(value);
    setQuote(null);
    setError("");
    setLoading(false);
  }

  async function fetchQuote() {
    if (!validAmount) {
      setError("Enter an amount between 0.1 and 1000 USDC");
      return;
    }

    requestRef.current?.abort();

    const controller = new AbortController();
    requestRef.current = controller;

    setLoading(true);
    setError("");
    setQuote(null);

    try {
      const params = new URLSearchParams({
        assetId,
        amount,
      });

      const response = await fetch(
        `/api/swap/quote?${params.toString()}`,
        {
          cache: "no-store",
          signal: controller.signal,
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || "Unable to fetch quote"
        );
      }

      if (!controller.signal.aborted) {
        setQuote(result.data);
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to fetch swap quote"
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }

  return (
    <section className="min-w-0 space-y-6 rounded-2xl border border-slate-800 bg-[#111827] p-4 sm:p-6">

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">
          Swap & Transaction Intelligence
        </h2>

        <ArrowLeftRight
          size={20}
          className="text-emerald-400"
        />
      </div>
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-5">
          {/* Input token */}

          <div className="rounded-xl border border-slate-800 bg-[#090e17] p-4">
            <p className="text-sm text-slate-400">
              You pay
            </p>

            <div className="mt-3 flex items-center gap-3">
              <input
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={(event) =>
                  updateAmount(event.target.value)
                }
                placeholder="0.00"
                className="w-full min-w-0 bg-transparent text-2xl font-bold outline-none"
              />

              <span className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-semibold">
                USDC
              </span>
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2">
              {["5", "10", "25", "100"].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => updateAmount(value)}
                  className={`rounded-lg py-2 text-xs ${amount === value
                    ? "bg-emerald-950 text-emerald-400"
                    : "bg-slate-800 text-slate-400 hover:text-white"
                    }`}
                >
                  ${value}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-center">
            <div className="rounded-xl border border-slate-700 bg-slate-800 p-2">
              <ArrowDown
                size={20}
                className="text-emerald-400"
              />
            </div>
          </div>

          {/* Output token */}

          <div className="rounded-xl border border-slate-800 bg-[#090e17] p-4">
            <p className="text-sm text-slate-400">
              Estimated output
            </p>

            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="break-all text-2xl font-bold">
                {activeQuote?.outputAmount ?? "—"}
                {activeQuote && (
                  <span className="block text-xs font-normal text-slate-400">
                    Unscaled token units
                  </span>
                )}
              </span>

              <span className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-semibold uppercase">
                {symbol}
              </span>
            </div>
          </div>

          {/* Quote details */}

          {activeQuote && (
            <div className="space-y-3 rounded-xl bg-[#090e17] p-4 text-sm">

              <div className="flex justify-between gap-3">
                <span className="text-slate-400">
                  Network
                </span>
                <span>Solana</span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-slate-400">
                  Router
                </span>
                <span className="capitalize">
                  {activeQuote.router}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-slate-400">
                  Reported price impact
                </span>

                <span>
                  {activeQuote.priceImpactPercent === null
                    ? "—"
                    : `${activeQuote.priceImpactPercent.toFixed(2)}%`}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-slate-400">
                  Quoted fee rate
                </span>

                <span>
                  {(activeQuote.feeBps / 100).toFixed(2)}%
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-slate-400">
                  Slippage
                </span>

                <span>
                  {(activeQuote.slippageBps / 100).toFixed(2)}%
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-slate-400">
                  Quoted minimum output
                </span>

                <span className="break-all text-right">
                  {activeQuote.minimumOutput}

                  <span className="ml-1 text-xs text-slate-400">
                    (unscaled)
                  </span>
                </span>
              </div>

              <div className="border-t border-slate-800 pt-3">
                <p className="mb-2 text-xs text-slate-400">
                  Swap route
                </p>

                {activeQuote.routePlan.map((route, index) => (
                  <div
                    key={`${route.swapInfo.ammKey}-${index}`}
                    className="mb-2 flex justify-between rounded-lg bg-slate-800 p-3"
                  >
                    <span>
                      {route.swapInfo.label}
                    </span>

                    <span>
                      {route.percent}%
                    </span>
                  </div>
                ))}
              </div>

              <p className="text-xs text-slate-500">
                Quote fetched at{" "}
                {new Date(
                  activeQuote.fetchedAt
                ).toLocaleTimeString()}
              </p>
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-5">

          {/* Price impact notice */}

          {activeQuote &&
            activeQuote.priceImpactPercent !== null &&
            Math.abs(activeQuote.priceImpactPercent) >= 3 && (
              <div className="flex gap-3 rounded-xl border border-amber-900 bg-amber-950/20 p-3 text-xs text-amber-400">
                <AlertTriangle
                  size={18}
                  className="shrink-0"
                />

                <p>
                  Significant reported price deviation.
                  Review a fresh executable quote before
                  approving any transaction.
                </p>
              </div>
            )}

          {error && (
            <div className="rounded-xl border border-red-900 bg-red-950/20 p-3 text-sm text-red-400">
              {error}
            </div>
          )}

          {/* Quote button */}

          <button
            type="button"
            onClick={fetchQuote}
            disabled={loading || !validAmount}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 font-semibold text-black transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />

            {loading
              ? "Fetching Quote..."
              : activeQuote
                ? "Refresh Quote"
                : "Get Swap Quote"}
          </button>

          {/* Wallet connection */}

          {!connected ? (
            <div className="space-y-2 text-center">
              <p className="text-xs text-slate-400">
                Connect your Solana wallet
              </p>

              <WalletButton />
            </div>
          ) : (
            <button
              type="button"
              disabled
              className="w-full cursor-not-allowed rounded-xl bg-slate-800 py-3 text-sm font-semibold text-slate-400"
            >
              Swap — Execution Coming Soon
            </button>
          )}

          <div className="flex items-start gap-2 text-xs leading-relaxed text-slate-500">
            <Info size={15} className="shrink-0" />

            <p>
              Quotes are indicative and may change.
              Network fees and execution terms will be
              calculated when a wallet-specific order
              is generated.
            </p>
          </div>
        </div>
      </div>

      {connected && activeQuote && (
        <div className="min-w-0 border-t border-slate-800 pt-6">
          <TransactionReview
            key={`${assetId}:${amount}`}
            assetId={assetId}
            amount={amount}
          />
        </div>
      )}
      <p className="text-center text-xs text-slate-500">
        Powered by Jupiter · Solana
      </p>
    </section>
  );
}
