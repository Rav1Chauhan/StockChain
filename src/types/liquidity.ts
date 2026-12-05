
export interface LiquidityPool {
  id: string;
  name: string;
  address: string;
  dex: string;
  liquidity: number | null;
  volume24h: number | null;
  price: number | null;
  change24h: number | null;
  transactions24h: number | null;
  referencePair: boolean;
}

export interface DexDistribution {
  dex: string;
  liquidity: number;
  percentage: number;
}

export interface RiskIndicator {
  title: string;
  severity: "info" | "caution";
  description: string;
}

export interface LiquidityData {
  mint: string;
  network: string;
  poolCount: number;
  totalLiquidity: number;
  totalVolume24h: number;
  transactions24h: number;
  referenceLiquidity: number;
  referencePairShare: number | null;
  largestPoolShare: number | null;
  dexDistribution: DexDistribution[];
  indicators: RiskIndicator[];
  pools: LiquidityPool[];
  coverage: string;
  fetchedAt: string;
}
