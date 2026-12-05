import { NextResponse } from "next/server";
import { coingeckoFetch } from "@/lib/coingecko";
import type { TokenizedStock } from "@/types/stock";

export async function GET() {
  try {
    const stocks = await coingeckoFetch<TokenizedStock[]>(
      "/coins/markets",
      {
        vs_currency: "usd",
        category: "xstocks-ecosystem",
        order: "market_cap_desc",
        per_page: "100",
        page: "1",
        sparkline: "false",
      }
    );

    return NextResponse.json({
      success: true,
      count: stocks.length,
      data: stocks,
      source: "CoinGecko",
    });
  } catch (error) {
    console.error("Stock discovery failed:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to fetch tokenized stocks",
      },
      { status: 502 }
    );
  }
}
