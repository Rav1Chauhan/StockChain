import { NextResponse } from "next/server";
import { Connection, PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { valuePortfolio } from "@/lib/portfolioValuation";
const TOKEN_PROGRAMS = [
  new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"),
  new PublicKey("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"),
];

const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

interface TokenHolding {
  mint: string;
  amount: number;
  decimals: number;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get("address");

  if (!address) {
    return NextResponse.json(
      { success: false, error: "Wallet address required" },
      { status: 400 },
    );
  }

  let owner: PublicKey;

  try {
    owner = new PublicKey(address);
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid wallet address" },
      { status: 400 },
    );
  }

  const rpcUrl = process.env.HELIUS_RPC_URL;

  if (!rpcUrl) {
    return NextResponse.json(
      { success: false, error: "RPC not configured" },
      { status: 500 },
    );
  }

  try {
    const connection = new Connection(rpcUrl, "confirmed");

    const [lamports, ...accounts] = await Promise.all([
      connection.getBalance(owner),

      ...TOKEN_PROGRAMS.map((programId) =>
        connection.getParsedTokenAccountsByOwner(
          owner,
          { programId },
          "confirmed",
        ),
      ),
    ]);

    const holdings = new Map<string, TokenHolding>();

    for (const result of accounts) {
      for (const account of result.value) {
        const info = account.account.data.parsed.info;

        const mint: string = info.mint;
        const amount = Number(info.tokenAmount.uiAmountString);

        if (!Number.isFinite(amount) || amount <= 0) {
          continue;
        }

        const existing = holdings.get(mint);

        holdings.set(mint, {
          mint,
          amount: (existing?.amount ?? 0) + amount,
          decimals: info.tokenAmount.decimals,
        });
      }
    }
    const tokens = Array.from(holdings.values());

    const solBalance = lamports / LAMPORTS_PER_SOL;

    const usdcBalance = holdings.get(USDC_MINT)?.amount ?? 0;

    const valuation = await valuePortfolio(solBalance, tokens).catch(
      () => null,
    );
    return NextResponse.json(
      {
        success: true,
        data: {
          address: owner.toBase58(),
          solBalance,
          usdcBalance,
          tokens,
          valuation,
          updatedAt: new Date().toISOString(),
        },
        source: "Solana via Helius + CoinGecko",
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    console.warn("Portfolio RPC request failed");

    return NextResponse.json(
      {
        success: false,
        error: "Unable to fetch wallet balances",
      },
      { status: 502 },
    );
  }
}
