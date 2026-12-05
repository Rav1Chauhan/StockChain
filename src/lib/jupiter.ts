import "server-only";

import type { JupiterOrder } from "@/types/swap";

export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

const BASE_URL = process.env.JUPITER_BASE_URL || "https://api.jup.ag/swap/v2";

export async function getSwapOrder({
  inputMint,
  outputMint,
  amount,
  taker,
}: {
  inputMint: string;
  outputMint: string;
  amount: string;
  taker?: string;
}): Promise<JupiterOrder> {
  const apiKey = process.env.JUPITER_API_KEY;

  if (!apiKey) {
    throw new Error("Jupiter API key missing");
  }

  const url = new URL(`${BASE_URL}/order`);

  url.searchParams.set("inputMint", inputMint);
  url.searchParams.set("outputMint", outputMint);
  url.searchParams.set("amount", amount);
  if (taker) {
    url.searchParams.set("taker", taker);
  }

  const response = await fetch(url.toString(), {
    headers: {
      accept: "application/json",
      "x-api-key": apiKey,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`Jupiter API error: ${response.status}`);
  }

  const order: JupiterOrder = await response.json();

  if (
    order.errorCode ||
    order.errorMessage ||
    !order.outAmount ||
    !/^\d+$/.test(order.outAmount) ||
    BigInt(order.outAmount) <= BigInt(0) ||
    !order.routePlan?.length
  ) {
    throw new Error("No valid swap route available");
  }

  if (
    order.inputMint !== inputMint ||
    order.outputMint !== outputMint ||
    order.inAmount !== amount
  ) {
    throw new Error("Unexpected swap response");
  }

  return order;
}
