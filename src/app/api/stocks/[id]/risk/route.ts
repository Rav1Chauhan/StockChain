
import { NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";

import { coingeckoFetch } from "@/lib/coingecko";
import { inspectTokenRisk } from "@/lib/tokenRisk";

interface CoinDetails {
  platforms?: Record<string, string>;
}

export async function GET(
  request: Request,
  context: {
    params: Promise<{ id: string }>;
  }
) {
  const { id } = await context.params;

  if (!/^[a-z0-9-]{1,150}$/.test(id)) {
    return NextResponse.json(
      {
        success: false,
        error: "Invalid asset ID",
      },
      { status: 400 }
    );
  }

  try {
    const coin = await coingeckoFetch<CoinDetails>(
      `/coins/${id}`,
      {
        localization: "false",
        tickers: "false",
        market_data: "false",
        community_data: "false",
        developer_data: "false",
      }
    );

    const mint = coin.platforms?.solana;

    if (!mint) {
      return NextResponse.json(
        {
          success: false,
          error: "Solana mint unavailable",
        },
        { status: 404 }
      );
    }

    const mintAddress =
      new PublicKey(mint).toBase58();

    const risk =
      await inspectTokenRisk(mintAddress);

    return NextResponse.json(
      {
        success: true,
        data: risk,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Unable to inspect token risk",
      },
      { status: 502 }
    );
  }
}
