
export interface ValuedAsset {
  id: string | null;
  mint: string | null;
  name: string;
  symbol: string;
  image: string | null;
  amount: number;
  price: number | null;
  value: number | null;
  change24h: number | null;
  isXStock: boolean;
}

export interface AllocationItem {
  name: string;
  symbol: string;
  value: number;
  percentage: number;
}

export interface PortfolioValuation {
  assets: ValuedAsset[];
  totalValue: number;
  xStocksValue: number;
  unpricedAssets: number;
  allocation: AllocationItem[];
}
