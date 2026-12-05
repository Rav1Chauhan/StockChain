
"use client";

import Link from "next/link";
import {
    ArrowLeft,
    Wallet,
    RefreshCw,
    Coins,
    ExternalLink,
} from "lucide-react";

import WalletButton from "@/components/WalletButton";
import { usePortfolio } from "@/hooks/usePortfolio";
import PortfolioIntelligence from "@/components/PortfolioIntelligence";

export default function PortfolioPage() {
    const {
        connected,
        publicKey,
        solBalance,
        usdcBalance,
        tokens,
        valuation,
        loading,
        error,
        refresh,
    } = usePortfolio();

    return (
        <main className="min-h-screen bg-[#090e17] text-white">
            <div className="mx-auto max-w-7xl px-6 py-8">

                <header className="mb-10 flex flex-wrap items-center justify-between gap-4">
                    <Link
                        href="/"
                        className="flex items-center gap-2 text-slate-400 hover:text-white"
                    >
                        <ArrowLeft size={18} />
                        Back to Markets
                    </Link>

                    <WalletButton />
                </header>

                <h1 className="text-4xl font-bold">
                    My <span className="text-emerald-400">Portfolio</span>
                </h1>

                <p className="mt-2 text-slate-400">
                    Track your Solana wallet and tokenized assets.
                </p>

                {!connected ? (
                    <div className="mt-10 rounded-2xl border border-slate-800 bg-slate-900 p-12 text-center">
                        <Wallet className="mx-auto mb-4 text-emerald-400" size={48} />

                        <h2 className="text-xl font-semibold">
                            Connect your wallet
                        </h2>

                        <p className="my-4 text-slate-400">
                            Connect a Solana wallet to view your holdings.
                        </p>

                        <div className="flex justify-center">
                            <WalletButton />
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                            <p className="break-all text-sm text-slate-400">
                                {publicKey?.toBase58()}
                            </p>

                            <button
                                onClick={refresh}
                                disabled={loading}
                                className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2 disabled:opacity-50"
                            >
                                <RefreshCw
                                    size={16}
                                    className={loading ? "animate-spin" : ""}
                                />
                                Refresh
                            </button>
                        </div>

                        {error && (
                            <div className="mt-5 rounded-xl border border-red-900 bg-red-950/30 p-4 text-red-400">
                                {error}
                            </div>
                        )}

                        <div className="mt-6 grid gap-4 md:grid-cols-3">
                            {[
                                {
                                    label: "SOL Balance",
                                    value: `${solBalance.toFixed(4)} SOL`,
                                },
                                {
                                    label: "USDC Balance",
                                    value: `${usdcBalance.toFixed(2)} USDC`,
                                },
                                {
                                    label: "Token Holdings",
                                    value: tokens.length.toString(),
                                },
                            ].map((item) => (
                                <div
                                    key={item.label}
                                    className="rounded-2xl border border-slate-800 bg-[#111827] p-6"
                                >
                                    <p className="text-sm text-slate-400">
                                        {item.label}
                                    </p>

                                    <h2 className="mt-3 text-2xl font-bold">
                                        {loading
                                            ? "Loading..."
                                            : error
                                                ? "Unavailable"
                                                : item.value}
                                    </h2>
                                </div>
                            ))}
                        </div>
                        {!loading && !error && valuation && (
                            <PortfolioIntelligence valuation={valuation} />
                        )}

                        {!loading && !error && !valuation && (
                            <div className="mt-6 rounded-xl border border-amber-900 bg-amber-950/20 p-4 text-amber-400">
                                Market valuation is temporarily unavailable.
                                Your on-chain balances are still available.
                            </div>
                        )}
                        <section className="mt-10">
                            <h2 className="mb-5 flex items-center gap-2 text-xl font-semibold">
                                <Coins size={22} className="text-emerald-400" />
                                Wallet Tokens
                            </h2>

                            <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-[#111827]">
                                <table className="w-full text-left">
                                    <thead className="border-b border-slate-800 text-sm text-slate-400">
                                        <tr>
                                            <th className="p-4">Token Mint</th>
                                            <th className="p-4">Balance</th>
                                            <th className="p-4">Explorer</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {loading ? (
                                            <tr>
                                                <td colSpan={3} className="p-8 text-center text-slate-400">
                                                    Fetching wallet holdings...
                                                </td>
                                            </tr>
                                        ) : error ? (
                                            <tr>
                                                <td colSpan={3} className="p-8 text-center text-slate-400">
                                                    Token balances unavailable.
                                                </td>
                                            </tr>
                                        ) : tokens.length === 0 ? (
                                            <tr>
                                                <td colSpan={3} className="p-8 text-center text-slate-400">
                                                    No token holdings found.
                                                </td>
                                            </tr>
                                        ) : (
                                            tokens.map((token) => (
                                                <tr
                                                    key={token.mint}
                                                    className="border-b border-slate-800"
                                                >
                                                    <td className="p-4 font-mono text-sm">
                                                        {token.mint.slice(0, 8)}...
                                                        {token.mint.slice(-6)}
                                                    </td>

                                                    <td className="p-4">
                                                        {token.amount.toLocaleString(
                                                            undefined,
                                                            { maximumFractionDigits: 9 }
                                                        )}
                                                    </td>

                                                    <td className="p-4">
                                                        <a
                                                            href={`https://solscan.io/token/${token.mint}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center gap-2 text-emerald-400"
                                                        >
                                                            View
                                                            <ExternalLink size={14} />
                                                        </a>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    </>
                )}

                <footer className="mt-10 text-center text-xs text-slate-500">
                    Powered by Solana • Read-only wallet tracking
                </footer>
            </div>
        </main>
    );
}
