
"use client";

import { useMemo, type ReactNode } from "react";

import {
    ConnectionProvider,
    WalletProvider,
} from "@solana/wallet-adapter-react";

import {
    WalletModalProvider,
} from "@solana/wallet-adapter-react-ui";

import {
    PhantomWalletAdapter,
} from "@solana/wallet-adapter-phantom";

import {
    SolflareWalletAdapter,
} from "@solana/wallet-adapter-solflare";

import { clusterApiUrl } from "@solana/web3.js";

import "@solana/wallet-adapter-react-ui/styles.css";

export default function SolanaProvider({
    children,
}: {
    children: ReactNode;
}) {
    const endpoint = useMemo(
        () =>
            process.env.NEXT_PUBLIC_SOLANA_RPC_URL ||
            clusterApiUrl("mainnet-beta"),
        []
    );

    const wallets = useMemo(
        () => [
            new PhantomWalletAdapter(),
            new SolflareWalletAdapter(),
        ],
        []
    );

    return (
        <ConnectionProvider endpoint={endpoint}>
            <WalletProvider
                wallets={wallets}
                autoConnect
                onError={(error) => {
                    if (/reject|declin|cancel/i.test(error.message)) {
                        console.info("Wallet connection cancelled.");
                        return;
                    }

                    console.warn("Wallet error:", error);
                }}
            >
                <WalletModalProvider>
                    {children}
                </WalletModalProvider>
            </WalletProvider>
        </ConnectionProvider>
    );
}
