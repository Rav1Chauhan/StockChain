import { NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { z } from "zod";
import { getSupportedAsset } from "@/lib/supportedAssets";

import { coingeckoFetch } from "@/lib/coingecko";
import { getSwapOrder, USDC_MINT } from "@/lib/jupiter";

const QuoteSchema = z.object({
  assetId: z.string().regex(/^[a-z0-9-]{1,150}$/),
  amount: z.string().regex(/^\d{1,7}(\.\d{1,6})?$/),
});

interface AssetDetails {
  id: string;
  name: string;
  symbol: string;
  platforms?: Record<string, string>;
  detail_platforms?: Record<
    string,
    {
      decimal_place: number | null;
      contract_address: string;
    }
  >;
}

function toBaseUnits(amount: string): string {
  const [whole, fraction = ""] = amount.split(".");

  return (
    BigInt(whole) * BigInt(1000000) +
    BigInt(fraction.padEnd(6, "0"))
  ).toString();
}

function fromBaseUnits(amount: string, decimals: number): string {
  const raw = amount.padStart(decimals + 1, "0");

  if (decimals === 0) return raw;

  return raw.slice(0, -decimals) + "." + raw.slice(-decimals);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const parsed = QuoteSchema.safeParse({
    assetId: searchParams.get("assetId"),
    amount: searchParams.get("amount"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: "Invalid asset or USDC amount",
      },
      { status: 400 },
    );
  }

  const { assetId, amount } = parsed.data;
  const rawAmount = toBaseUnits(amount);

  // Temporary MVP quote limit: 0.1–1,000 USDC.
  if (
    BigInt(rawAmount) < BigInt(100000) ||
    BigInt(rawAmount) > BigInt(1000000000)
  ) {
    return NextResponse.json(
      {
        success: false,
        error: "Amount must be between 0.1 and 1000 USDC",
      },
      { status: 400 },
    );
  }

  try {
    const asset = await coingeckoFetch<AssetDetails>(
      `/coins/${encodeURIComponent(assetId)}`,
      {
        localization: "false",
        tickers: "false",
        market_data: "false",
        community_data: "false",
        developer_data: "false",
        sparkline: "false",
      },
    );

    const mint = asset.platforms?.solana;

    const decimals = asset.detail_platforms?.solana?.decimal_place;

    if (
      !mint ||
      typeof decimals !== "number" ||
      !Number.isInteger(decimals) ||
      decimals < 0 ||
      decimals > 18
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Solana asset metadata unavailable",
        },
        { status: 400 },
      );
    }

    const outputMint = new PublicKey(mint).toBase58();
    const supportedAsset = getSupportedAsset(assetId);

    if (
      supportedAsset &&
      (supportedAsset.mint !== outputMint ||
        supportedAsset.decimals !== decimals)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Verified asset metadata mismatch",
        },
        { status: 409 },
      );
    }
    if (outputMint === USDC_MINT) {
      return NextResponse.json(
        {
          success: false,
          error: "Input and output tokens must differ",
        },
        { status: 400 },
      );
    }

    const order = await getSwapOrder({
      inputMint: USDC_MINT,
      outputMint,
      amount: rawAmount,
    });

    const impact = Number(order.priceImpact);

    return NextResponse.json(
      {
        success: true,
        data: {
          assetId: asset.id,
          name: asset.name,
          symbol: asset.symbol.toUpperCase(),

          inputMint: USDC_MINT,
          outputMint,
          outputDecimals: decimals,

          inputAmount: amount,
          outputAmount: fromBaseUnits(order.outAmount, decimals),

          minimumOutput: fromBaseUnits(order.otherAmountThreshold, decimals),

          priceImpactPercent: Number.isFinite(impact) ? impact : null,

          slippageBps: order.slippageBps,
          feeBps: order.feeBps,
          feeMint: order.feeMint,

          router: order.router,
          routePlan: order.routePlan,

          executable: false,
          fetchedAt: new Date().toISOString(),
        },
        source: "Jupiter Swap API V2",
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    console.warn("Jupiter quote request failed");

    return NextResponse.json(
      {
        success: false,
        error: "Unable to fetch swap quote",
      },
      { status: 502 },
    );
  }
}
