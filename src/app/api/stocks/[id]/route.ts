
import { NextResponse } from "next/server";
import { coingeckoFetch } from "@/lib/coingecko";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!/^[a-z0-9-]{1,150}$/.test(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid asset ID" },
        { status: 400 }
      );
    }

    const data = await coingeckoFetch(
      `/coins/${encodeURIComponent(id)}`,
      {
        localization: "false",
        tickers: "false",
        market_data: "true",
        community_data: "false",
        developer_data: "false",
        sparkline: "false",
      }
    );

    return NextResponse.json({
      success: true,
      data,
      source: "CoinGecko",
    });
  } catch (error) {
    console.error("Asset details error:", error);

    return NextResponse.json(
      { success: false, error: "Unable to fetch asset" },
      { status: 502 }
    );
  }
}
