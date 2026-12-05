"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useCallback, useEffect, useState } from "react";

import type { PortfolioValuation } from "@/types/portfolio";

export interface TokenHolding {
  mint: string;
  amount: number;
  decimals: number;
}

interface PortfolioState {
  address: string;
  refreshKey: number;
  solBalance: number;
  usdcBalance: number;
  tokens: TokenHolding[];
  valuation: PortfolioValuation | null;
  error: string;
}

export function usePortfolio() {
  const { publicKey, connected } = useWallet();

  const address = publicKey?.toBase58();

  const [portfolio, setPortfolio] = useState<PortfolioState | null>(null);

  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!address || !connected) return;

    const controller = new AbortController();
    const walletAddress = address;

    async function fetchPortfolio() {
      try {
        const response = await fetch(
          `/api/portfolio?address=${encodeURIComponent(walletAddress)}`,
          {
            signal: controller.signal,
            cache: "no-store",
          },
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.error || "Portfolio request failed");
        }

        if (controller.signal.aborted) return;

        setPortfolio({
          address: walletAddress,
          refreshKey,
          solBalance: result.data.solBalance,
          usdcBalance: result.data.usdcBalance,
          tokens: result.data.tokens,
          valuation: result.data.valuation ?? null,
          error: "",
        });
      } catch (err) {
        if (controller.signal.aborted) return;

        setPortfolio({
          address: walletAddress,
          refreshKey,
          solBalance: 0,
          usdcBalance: 0,
          tokens: [],
          valuation: null,
          error:
            err instanceof Error ? err.message : "Unable to fetch portfolio",
        });
      }
    }

    void fetchPortfolio();

    return () => controller.abort();
  }, [address, connected, refreshKey]);

  const activePortfolio =
    connected &&
    address &&
    portfolio?.address === address &&
    portfolio.refreshKey === refreshKey
      ? portfolio
      : null;

  const loading = Boolean(connected && address && !activePortfolio);

  return {
    connected,
    publicKey,
    solBalance: activePortfolio?.solBalance ?? 0,
    usdcBalance: activePortfolio?.usdcBalance ?? 0,
    tokens: activePortfolio?.tokens ?? [],
    valuation: activePortfolio?.valuation ?? null,
    loading,
    error: activePortfolio?.error ?? "",
    refresh,
  };
}
