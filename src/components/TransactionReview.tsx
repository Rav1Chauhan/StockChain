
"use client";

import { useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";

import {
    ShieldCheck,
    AlertTriangle,
    CheckCircle2,
    XCircle,
    Loader2,
    RefreshCw,
} from "lucide-react";

interface OrderReview {
    inputAmount: string;
    outputAmount: string;
    minimumOutput: string;
    symbol: string;
    walletAddress: string;
    router: string;
    gasless: boolean;
    feeBps: number;
    priceImpactPercent: number;
    expireAt: string | null;
    executable: boolean;

    balanceValidation: {
        availableUSDC: number;
        requiredUSDC: string;
        hasEnoughUSDC: boolean;
        hasEnoughSOL: boolean;
        balanceCheckPassed: boolean;
    };
    simulation: {
        attempted: boolean;
        success: boolean;
        error: unknown;
        logs: string[];
        unitsConsumed: number | null;
        innerInstructionCount: number | null;
        simulatedAt: string;
        signatureVerification: boolean;
        executionApproved: boolean;
    };

    security: {
        walletIsRequiredSigner: boolean;
        blockhashValid: boolean;
        structuralChecksPassed: boolean;
        executionApproved: boolean;
        instructionCount: number;

        tokenAccountChecks: {
            inputATAReferenced: boolean;
            outputATAReferenced: boolean;
        };
    };
}

interface Props {
    assetId: string;
    amount: string;
}

export default function TransactionReview({
    assetId,
    amount,
}: Props) {
    const { publicKey, connected } = useWallet();

    const [order, setOrder] =
        useState<OrderReview | null>(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const walletAddress = publicKey?.toBase58();

    const activeOrder =
        connected &&
            order?.walletAddress === walletAddress &&
            order?.inputAmount === amount
            ? order
            : null;

    async function reviewTransaction() {
        if (!connected || !walletAddress) {
            setError("Connect your wallet first");
            return;
        }

        setLoading(true);
        setError("");
        setOrder(null);

        try {
            const response = await fetch(
                "/api/swap/order",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    body: JSON.stringify({
                        assetId,
                        amount,
                        walletAddress,
                    }),

                    cache: "no-store",
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.error || "Order review failed"
                );
            }

            setOrder(result.data);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to review transaction"
            );
        } finally {
            setLoading(false);
        }
    }

    if (!connected) {
        return null;
    }

    const checks = activeOrder
        ? [
            {
                label: "Wallet signer verified",
                passed:
                    activeOrder.security
                        .walletIsRequiredSigner,
            },
            {
                label: "Blockhash valid at inspection",
                passed:
                    activeOrder.security.blockhashValid,
            },
            {
                label: "Input token account referenced",
                passed:
                    activeOrder.security.tokenAccountChecks
                        .inputATAReferenced,
            },
            {
                label: "Output token account referenced",
                passed:
                    activeOrder.security.tokenAccountChecks
                        .outputATAReferenced,
            },
            {
                label: "Sufficient USDC balance",
                passed:
                    activeOrder.balanceValidation
                        .hasEnoughUSDC,
            },
            {
                label: "Estimated SOL fees covered",
                passed:
                    activeOrder.balanceValidation
                        .hasEnoughSOL,
            },
            {
                label: "Full execution approval",
                passed:
                    activeOrder.security.executionApproved,
            },
        ]
        : [];

    return (
        <div className="mt-5 w-full min-w-0 space-y-4 rounded-xl border border-slate-700 bg-slate-900 p-4 text-slate-100">

            <div className="flex items-center gap-2">
                <ShieldCheck
                    size={20}
                    className="text-blue-400"
                />

                <h3 className="font-semibold">
                    Transaction Review
                </h3>
            </div>

            <p className="text-xs text-zinc-400">
                Inspect your wallet-specific swap order
                before authorizing any transaction.
            </p>

            <button
                onClick={reviewTransaction}
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
            >
                {loading ? (
                    <Loader2
                        size={16}
                        className="animate-spin"
                    />
                ) : (
                    <RefreshCw size={16} />
                )}

                {loading
                    ? "Inspecting transaction..."
                    : "Review Transaction"}
            </button>

            {error && (
                <div className="rounded-lg border border-red-900 bg-red-950/30 p-3 text-sm text-red-400">
                    {error}
                </div>
            )}

            {activeOrder && (
                <>
                    <div className="space-y-3 rounded-lg bg-zinc-900 p-4">

                        {[
                            [
                                "You pay",
                                `${activeOrder.inputAmount} USDC`,
                            ],
                            [
                                "Estimated output",
                                `${activeOrder.outputAmount} ${activeOrder.symbol.toUpperCase()} (unscaled)`,
                            ],
                            [
                                "Minimum output (unscaled)",
                                activeOrder.minimumOutput,
                            ],
                            [
                                "Router",
                                activeOrder.router,
                            ],
                            [
                                "Reported fee",
                                `${(activeOrder.feeBps / 100).toFixed(2)}%`,
                            ],
                            [
                                "Reported price impact",
                                `${activeOrder.priceImpactPercent.toFixed(2)}%`,
                            ],
                            [
                                "Gas sponsored",
                                activeOrder.gasless ? "Yes" : "No",
                            ],
                            [
                                "Available USDC",
                                activeOrder.balanceValidation
                                    .availableUSDC.toFixed(6),
                            ],
                        ].map(([label, value]) => (
                            <div
                                key={label}
                                className="flex justify-between gap-3 text-sm"
                            >
                                <span className="text-zinc-400">
                                    {label}
                                </span>

                                <span className="font-medium">
                                    {value}
                                </span>
                            </div>
                        ))}
                    </div>

                    <div className="space-y-3">

                        <h4 className="text-sm font-semibold">
                            Inspection Results
                        </h4>

                        {checks.map((check) => (
                            <div
                                key={check.label}
                                className="flex items-center justify-between gap-2 text-sm"
                            >
                                <span className="text-zinc-300">
                                    {check.label}
                                </span>

                                {check.passed ? (
                                    <CheckCircle2
                                        size={17}
                                        className="text-emerald-400"
                                    />
                                ) : (
                                    <XCircle
                                        size={17}
                                        className="text-red-400"
                                    />
                                )}
                            </div>
                        ))}
                    </div>

                    {!activeOrder.balanceValidation
                        .hasEnoughUSDC && (
                            <div className="flex gap-2 rounded-lg border border-amber-900 bg-amber-950/30 p-3 text-xs text-amber-400">

                                <AlertTriangle
                                    size={18}
                                    className="shrink-0"
                                />

                                Insufficient USDC balance.
                                This transaction cannot be executed.
                            </div>

                        )}

                    <div className="space-y-3 rounded-xl border border-slate-700 bg-slate-950 p-4">

                        <div className="flex items-center justify-between gap-2">

                            <h4 className="text-sm font-semibold">
                                Transaction Simulation
                            </h4>

                            <span
                                className={`rounded-full px-2 py-1 text-xs font-medium ${activeOrder.simulation.success
                                    ? "bg-emerald-500/10 text-emerald-400"
                                    : "bg-red-500/10 text-red-400"
                                    }`}
                            >
                                {activeOrder.simulation.success
                                    ? "Passed"
                                    : "Failed"}
                            </span>

                        </div>

                        <div className="flex justify-between gap-2 text-xs">
                            <span className="text-slate-400">
                                Compute units consumed
                            </span>

                            <span className="font-medium">
                                {activeOrder.simulation.unitsConsumed
                                    ?.toLocaleString() ?? "Unavailable"}
                            </span>
                        </div>

                        <div className="flex justify-between gap-2 text-xs">
                            <span className="text-slate-400">
                                Signature verification
                            </span>

                            <span className="text-amber-400">
                                Disabled
                            </span>
                        </div>

                        {!activeOrder.simulation.success && (
                            <div className="rounded-lg border border-red-900 bg-red-950/30 p-3 text-xs text-red-400">

                                {activeOrder.simulation.logs.some(
                                    (log) =>
                                        log.includes("AccountNotInitialized") &&
                                        log.includes("taker_input_mint_token_account")
                                )
                                    ? "Required input token account is not initialized."
                                    : "Transaction simulation failed. Review the program logs."}

                            </div>
                        )}

                        {activeOrder.simulation.logs.some(
                            (log) =>
                                log.toLowerCase().includes("permanent delegate")
                        ) && (
                                <div className="rounded-lg border border-amber-900 bg-amber-950/30 p-3 text-xs text-amber-400">

                                    <div className="mb-2 flex items-center gap-2">
                                        <AlertTriangle size={16} />
                                        <span className="font-semibold">
                                            Token Authority Risk
                                        </span>
                                    </div>

                                    Simulation detected a permanent delegate
                                    warning. An authorized delegate may transfer
                                    or burn tokens without the holder&apos;s approval.

                                </div>
                            )}

                        <details className="rounded-lg border border-slate-800 p-3">

                            <summary className="cursor-pointer text-xs font-medium text-slate-300">
                                View simulation logs
                                ({activeOrder.simulation.logs.length})
                            </summary>

                            <div className="mt-3 max-h-64 space-y-2 overflow-auto">

                                {activeOrder.simulation.logs.map(
                                    (log, index) => (
                                        <p
                                            key={index}
                                            className="break-all font-mono text-[10px] leading-relaxed text-slate-400"
                                        >
                                            {log}
                                        </p>
                                    )
                                )}

                            </div>

                        </details>

                        <p className="text-[11px] text-slate-500">
                            Simulated without broadcasting a transaction.
                            Simulation does not guarantee execution safety.
                        </p>

                    </div>


                    <p className="text-xs text-zinc-500">
                        Inspection results are a snapshot.
                        Orders may expire. No transaction has
                        been signed or submitted.
                    </p>

                    <button
                        disabled
                        className="w-full cursor-not-allowed rounded-lg bg-zinc-800 py-3 text-sm font-medium text-zinc-500"
                    >
                        Signing Disabled — Preview Mode
                    </button>
                </>
            )}
        </div>
    );
}
