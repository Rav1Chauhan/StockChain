export interface SwapRoute {
  percent: number;
  bps: number;
  usdValue?: number;
  swapInfo: {
    ammKey: string;
    label: string;
    inputMint: string;
    outputMint: string;
    inAmount: string;
    outAmount: string;
  };
}

export interface JupiterOrder {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  otherAmountThreshold: string;
  swapMode: string;
  swapType: string;
  slippageBps: number;
  priceImpactPct: string;
  priceImpact: number;
  routePlan: SwapRoute[];

  feeBps: number;
  feeMint: string;

  signatureFeeLamports: number;
  prioritizationFeeLamports: number;
  rentFeeLamports: number;

  transaction: string | null;
  taker: string | null;
  requestId: string;

  router: string;
  mode: string;
  gasless: boolean;
  guaranteedPrice: boolean;

  inUsdValue: number;
  outUsdValue: number;

  errorCode?: number;
  errorMessage?: string;
  quoteId?: string;
  maker?: string;
  expireAt?: string;
  transactionVersion?: number;

  signatureFeePayer?: string | null;
  prioritizationFeePayer?: string | null;
  rentFeePayer?: string | null;

  platformFee?: {
    feeBps: number;
    feeMint: string;
  };
}

export interface SwapQuote {
  assetId: string;
  name: string;
  symbol: string;
  inputMint: string;
  outputMint: string;
  outputDecimals: number;
  inputAmount: string;
  outputAmount: string;
  minimumOutput: string;
  priceImpactPercent: number | null;
  slippageBps: number;
  feeBps: number;
  feeMint: string;
  router: string;
  routePlan: SwapRoute[];
  executable: boolean;
  fetchedAt: string;
}
