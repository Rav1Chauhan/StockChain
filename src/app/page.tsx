
"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  TrendingUp,
  Layers3,
  BarChart3,
  RefreshCw,
  ArrowUpRight,

} from "lucide-react";

import type { TokenizedStock } from "@/types/stock";
import WalletButton from "@/components/WalletButton";
const usd = (value: number | null) =>
  value == null
    ? "—"
    : new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(value);

const compact = (value: number | null) =>
  value == null
    ? "—"
    : new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      notation: "compact",
      maximumFractionDigits: 2,
    }).format(value);

export default function Home() {
  const [stocks, setStocks] = useState<TokenizedStock[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState("");
  const [sort, setSort] = useState("market");

  const fetchStocks = useCallback(async () => {
    try {
      const response = await fetch("/api/stocks");
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error("Unable to load market data");
      }

      setError("");
      setStocks(result.data);
      setUpdated(new Date().toLocaleTimeString());
    } catch {
      setError("Market data unavailable. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialFetch = setTimeout(() => {
      void fetchStocks();
    }, 0);

    const interval = setInterval(() => {
      void fetchStocks();
    }, 60000);

    return () => {
      clearTimeout(initialFetch);
      clearInterval(interval);
    };
  }, [fetchStocks]);

  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim();

    const assets = stocks.filter(
      (stock) =>
        stock.name.toLowerCase().includes(query) ||
        stock.symbol.toLowerCase().includes(query)
    );

    return assets.sort((a, b) => {
      if (sort === "price")
        return (b.current_price ?? -Infinity) -
          (a.current_price ?? -Infinity);

      if (sort === "gainers")
        return (b.price_change_percentage_24h ?? -Infinity) -
          (a.price_change_percentage_24h ?? -Infinity);

      if (sort === "volume")
        return (b.total_volume ?? -Infinity) -
          (a.total_volume ?? -Infinity);

      return (b.market_cap ?? -Infinity) -
        (a.market_cap ?? -Infinity);
    });
  }, [stocks, search, sort]);

  const volume = stocks.reduce(
    (total, stock) => total + (stock.total_volume ?? 0),
    0
  );

  const gainers = stocks.filter(
    (stock) => (stock.price_change_percentage_24h ?? 0) > 0
  ).length;

  const stats = [
    {
      label: "Listed Assets",
      value: stocks.length.toString(),
      icon: Layers3,
    },
    {
      label: "Listed Assets 24h Volume",
      value: compact(volume),
      icon: BarChart3,
    },
    {
      label: "Positive Movers",
      value: gainers.toString(),
      icon: TrendingUp,
    },
  ];

  return (
    <main className="min-h-screen bg-[#090e17] text-white">
      <header className="border-b border-slate-800">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-500 p-2 text-black">
              <TrendingUp size={24} />
            </div>

            <div>
              <h1 className="text-xl font-bold">
                Stock<span className="text-emerald-400">Chain</span>
              </h1>
              <p className="text-xs text-slate-400">
                Traditional Finance × DeFi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/portfolio"
              className="rounded-xl border border-slate-700 px-4 py-3 text-sm font-medium hover:bg-slate-800"
            >
              My Portfolio
            </Link>

            <WalletButton />
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-10">
        <div className="mb-8">
          <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
            Solana RWA Explorer
          </span>

          <h2 className="mt-5 text-4xl font-bold tracking-tight md:text-5xl">
            Explore global markets.
            <br />
            <span className="text-emerald-400">
              Discover tokenized assets.
            </span>
          </h2>

          <p className="mt-4 max-w-xl text-slate-400">
            Discover tokenized stocks, ETFs and real-world
            assets with transparent market data.
          </p>
        </div>

        <div className="mb-8 grid gap-4 md:grid-cols-3">
          {stats.map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">{label}</p>
                <Icon size={20} className="text-emerald-400" />
              </div>

              <p className="mt-3 text-3xl font-semibold">
                {loading ? "—" : value}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/30">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 p-5">
            <div>
              <h3 className="text-xl font-semibold">
                Tokenized Markets
              </h3>
              <p className="text-sm text-slate-400">
                {filtered.length} assets
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3">
                <Search size={17} className="text-slate-400" />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search assets..."
                  className="w-40 bg-transparent py-2.5 text-sm outline-none"
                />
              </div>

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm"
              >
                <option value="market">Market Cap</option>
                <option value="price">Highest Price</option>
                <option value="gainers">Top Gainers</option>
                <option value="volume">Trading Volume</option>
              </select>

              <button
                onClick={fetchStocks}
                aria-label="Refresh market data"
                className="rounded-xl border border-slate-700 p-3 hover:bg-slate-800"
              >
                <RefreshCw size={17} />
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="p-5 text-red-400">
              {error}
            </p>
          )}

          {loading ? (
            <div className="p-16 text-center text-slate-400">
              Loading market data...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left">
                <thead className="text-xs uppercase text-slate-500">
                  <tr>
                    {[
                      "#",
                      "Asset",
                      "Price",
                      "24h Change",
                      "Market Cap",
                      "24h Volume",
                      "Details",
                    ].map((heading) => (
                      <th key={heading} className="px-5 py-4">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {filtered.map((stock, index) => {
                    const change = stock.price_change_percentage_24h;

                    return (
                      <tr
                        key={stock.id}
                        className="border-t border-slate-800/70 transition hover:bg-slate-800/40"
                      >
                        <td className="px-5 py-4 text-sm text-slate-500">
                          {index + 1}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={stock.image}
                              alt=""
                              width={36}
                              height={36}
                              loading="lazy"
                              className="rounded-full bg-white object-contain"
                            />

                            <div>
                              <p className="font-medium">
                                {stock.name}
                              </p>
                              <p className="text-xs uppercase text-slate-400">
                                {stock.symbol}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4 font-medium">
                          {usd(stock.current_price)}
                        </td>

                        <td
                          className={`px-5 py-4 font-medium ${change == null
                            ? "text-slate-400"
                            : change >= 0
                              ? "text-emerald-400"
                              : "text-red-400"
                            }`}
                        >
                          {change == null
                            ? "—"
                            : `${change > 0 ? "+" : ""}${change.toFixed(2)}%`}
                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          {compact(stock.market_cap)}
                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          {compact(stock.total_volume)}
                        </td>

                        <td className="px-5 py-4">
                          <Link
                            href={`/stocks/${encodeURIComponent(stock.id)}`}
                            className="inline-flex items-center gap-1 text-sm text-emerald-400"
                          >
                            View <ArrowUpRight size={14} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {filtered.length === 0 && (
                <p className="p-10 text-center text-slate-400">
                  No assets found.
                </p>
              )}
            </div>
          )}
        </div>

        <footer className="mt-8 text-sm text-slate-500">
          <div className="flex flex-wrap justify-between gap-3">
            <a
              href="https://www.coingecko.com/en/api"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400"
            >
              Data provided by CoinGecko
            </a>

            <p>Last fetched: {updated || "—"}</p>
          </div>

          <p className="mt-4 text-xs">
            Tokenized assets are not necessarily equivalent to
            direct share ownership. Prices and availability may
            vary across networks and trading venues.
          </p>
        </footer>
      </section>
    </main>
  );
}
