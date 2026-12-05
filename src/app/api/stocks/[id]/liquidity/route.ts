
import { NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";

import { coingeckoFetch } from "@/lib/coingecko";
import { analyzeLiquidity } from "@/lib/liquidity";

interface AssetDetails {
  platforms?: Record<string, string>;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!/^[a-z0-9-]{1,150}$/.test(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid asset ID",
        },
        { status: 400 }
      );
    }

    const asset = await coingeckoFetch<AssetDetails>(
      `/coins/${encodeURIComponent(id)}`,
      {
        localization: "false",
        tickers: "false",
        market_data: "false",
        community_data: "false",
        developer_data: "false",
        sparkline: "false",
      }
    );

    const mint = asset.platforms?.solana;

    if (!mint) {
      return NextResponse.json(
        {
          success: false,
          error: "No Solana mint available",
        },
        { status: 404 }
      );
    }

    const validatedMint = new PublicKey(mint).toBase58();

    const liquidity = await analyzeLiquidity(validatedMint);

    return NextResponse.json({
      success: true,
      data: liquidity,
      source: "CoinGecko Onchain API",
    });
  } catch {
    console.warn("Liquidity analysis failed");

    return NextResponse.json(
      {
        success: false,
        error: "Unable to fetch liquidity data",
      },
      { status: 502 }
    );
  }
}
