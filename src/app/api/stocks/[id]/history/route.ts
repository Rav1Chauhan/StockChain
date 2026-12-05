
import { NextResponse } from "next/server";
import { coingeckoFetch } from "@/lib/coingecko";

interface MarketChart {
  prices: [number, number][];
  market_caps: [number, number][];
  total_volumes: [number, number][];
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const days = searchParams.get("days") || "7";

    if (
      !/^[a-z0-9-]{1,150}$/.test(id) ||
      !["1", "7", "30", "90", "365"].includes(days)
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid parameters" },
        { status: 400 }
      );
    }

    const data = await coingeckoFetch<MarketChart>(
      `/coins/${encodeURIComponent(id)}/market_chart`,
      {
        vs_currency: "usd",
        days,
      }
    );

    return NextResponse.json({
      success: true,
      data: data.prices.map(([timestamp, price]) => ({
        timestamp,
        price,
      })),
      source: "CoinGecko",
    });
  } catch (error) {
    console.error("Price history error:", error);

    return NextResponse.json(
      { success: false, error: "Unable to fetch history" },
      { status: 502 }
    );
  }
}
