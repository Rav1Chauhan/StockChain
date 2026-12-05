import { NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { z } from "zod";
import { getWalletBalance } from "@/lib/walletBalance";

import { getSwapOrder, USDC_MINT } from "@/lib/jupiter";

import { inspectSwapTransaction } from "@/lib/swapValidation";

import { getSupportedAsset } from "@/lib/supportedAssets";

import { inspectTransactionSecurity } from "@/lib/transactionSecurity";

import { simulateSwapTransaction } from "@/lib/transactionSimulation";
import { inspectTokenRisk } from "@/lib/tokenRisk";

const OrderSchema = z.object({
  assetId: z.string().regex(/^[a-z0-9-]{1,150}$/),
  amount: z.string().regex(/^\d{1,7}(\.\d{1,6})?$/),
  walletAddress: z.string().min(32).max(44),
});

function toBaseUnits(amount: string): string {
  const [whole, fraction = ""] = amount.split(".");

  return (
    BigInt(whole) * BigInt(1000000) +
    BigInt(fraction.padEnd(6, "0"))
  ).toString();
}

function fromBaseUnits(amount: string, decimals: number): string {
  if (decimals === 0) return amount;

  const raw = amount.padStart(decimals + 1, "0");

  return raw.slice(0, -decimals) + "." + raw.slice(-decimals);
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Invalid JSON body",
      },
      { status: 400 },
    );
  }

  const parsed = OrderSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: "Invalid order parameters",
      },
      { status: 400 },
    );
  }

  const { assetId, amount, walletAddress } = parsed.data;

  let taker: string;

  try {
    taker = new PublicKey(walletAddress).toBase58();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Invalid wallet address",
      },
      { status: 400 },
    );
  }

  const asset = getSupportedAsset(assetId);

  if (!asset) {
    return NextResponse.json(
      {
        success: false,
        error: "Asset not supported for order generation",
      },
      { status: 400 },
    );
  }

  const rawAmount = toBaseUnits(amount);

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
    const mintInfo = await inspectTokenRisk(asset.mint);

    if (
      mintInfo.mint !== asset.mint ||
      mintInfo.isInitialized !== true ||
      mintInfo.decimals !== asset.decimals ||
      mintInfo.tokenStandard !== "Token-2022"
    ) {
      throw new Error("Asset mint validation failed");
    }
    const balance = await getWalletBalance(taker);

    const hasEnoughUSDC = BigInt(balance.usdcRaw) >= BigInt(rawAmount);
    const order = await getSwapOrder({
      inputMint: USDC_MINT,
      outputMint: asset.mint,
      amount: rawAmount,
      taker,
    });

    if (!order.transaction || !order.requestId) {
      throw new Error("Jupiter did not return a transaction");
    }

    if (order.taker !== taker) {
      throw new Error("Wallet address mismatch");
    }

    if (
      order.swapMode !== "ExactIn" ||
      !/^\d+$/.test(order.otherAmountThreshold) ||
      BigInt(order.otherAmountThreshold) <= BigInt(0) ||
      BigInt(order.otherAmountThreshold) > BigInt(order.outAmount)
    ) {
      throw new Error("Invalid order amounts");
    }

    if (order.expireAt) {
      const expiry = Number(order.expireAt);

      if (!Number.isFinite(expiry) || expiry * 1000 <= Date.now()) {
        throw new Error("Order expired");
      }
    }

    const inspection = inspectSwapTransaction(order.transaction, taker);
    const security = await inspectTransactionSecurity(
      order.transaction,
      taker,
      USDC_MINT,
      asset.mint,
    );
    const simulation = await simulateSwapTransaction(order.transaction);
    const walletNetworkFees = [
      {
        amount: order.signatureFeeLamports,
        payer: order.signatureFeePayer,
      },
      {
        amount: order.prioritizationFeeLamports,
        payer: order.prioritizationFeePayer,
      },
      {
        amount: order.rentFeeLamports,
        payer: order.rentFeePayer,
      },
    ];

    const requiredLamports = walletNetworkFees
      .filter((fee) => fee.payer === taker)
      .reduce((total, fee) => total + fee.amount, 0);

    const feePayersKnown = walletNetworkFees.every(
      (fee) =>
        Number.isSafeInteger(fee.amount) &&
        fee.amount >= 0 &&
        (fee.amount === 0 || Boolean(fee.payer)),
    );

    const hasEnoughSOL =
      feePayersKnown && balance.solLamports >= requiredLamports;

    return NextResponse.json(
      {
        success: true,
        data: {
          simulation,
          security,
          balanceValidation: {
            availableUSDC: balance.usdcBalance,
            requiredUSDC: amount,

            availableSOL: balance.solBalance,
            requiredSOL: requiredLamports / 1_000_000_000,

            hasEnoughUSDC,
            hasEnoughSOL,
            feePayersKnown,

            balanceCheckPassed: hasEnoughUSDC && hasEnoughSOL,
          },

          assetId,
          name: asset.name,
          symbol: asset.symbol,

          walletAddress: taker,
          inputMint: USDC_MINT,
          outputMint: asset.mint,

          inputAmount: amount,

          outputAmount: fromBaseUnits(order.outAmount, asset.decimals),

          minimumOutput: fromBaseUnits(
            order.otherAmountThreshold,
            asset.decimals,
          ),

          priceImpactPercent: order.priceImpact,
          slippageBps: order.slippageBps,

          feeBps: order.feeBps,
          platformFee: order.platformFee ?? null,

          router: order.router,
          swapType: order.swapType,
          gasless: order.gasless,
          guaranteedPrice: order.guaranteedPrice,

          networkFees: {
            signatureFeeLamports: order.signatureFeeLamports,

            prioritizationFeeLamports: order.prioritizationFeeLamports,

            rentFeeLamports: order.rentFeeLamports,

            signatureFeePayer: order.signatureFeePayer ?? null,

            prioritizationFeePayer: order.prioritizationFeePayer ?? null,

            rentFeePayer: order.rentFeePayer ?? null,
          },

          requestId: order.requestId,
          expireAt: order.expireAt ?? null,

          inspection,

          // Keep signing disabled until full validation.
          executable: false,
          status: "inspection_only",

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
    console.warn("Swap order generation failed");

    return NextResponse.json(
      {
        success: false,
        error: "Unable to generate swap order",
      },
      { status: 502 },
    );
  }
}
