import "server-only";
import { coingeckoFetch } from "@/lib/coingecko";

interface RegistryAsset {
  id: string;
  symbol: string;
  name: string;
  platforms: Record<string, string>;
}

interface TokenHolding {
  mint: string;
  amount: number;
  decimals: number;
}

interface TokenPrice {
  usd?: number;
  usd_24h_change?: number;
  last_updated_at?: number;
}

interface MarketAsset {
  id: string;
  image: string;
}

interface ValuedAsset {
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

export async function valuePortfolio(
  solBalance: number,
  tokens: TokenHolding[],
) {
  const assets: ValuedAsset[] = [];

  if (solBalance === 0 && tokens.length === 0) {
    return {
      assets,
      totalValue: 0,
      xStocksValue: 0,
      unpricedAssets: 0,
      allocation: [],
    };
  }

  const [registry, xStocks] = await Promise.all([
    coingeckoFetch<RegistryAsset[]>("/coins/list", {
      include_platform: "true",
    }),

    coingeckoFetch<MarketAsset[]>("/coins/markets", {
      vs_currency: "usd",
      category: "xstocks-ecosystem",
      per_page: "250",
      page: "1",
      sparkline: "false",
    }),
  ]);

  const registryMap = new Map<string, RegistryAsset>();

  for (const asset of registry) {
    const mint = asset.platforms?.solana;

    if (mint) {
      registryMap.set(mint, asset);
    }
  }

  const xStockMap = new Map(xStocks.map((asset) => [asset.id, asset]));

  const prices: Record<string, TokenPrice> = {};

  const mints = tokens.map((token) => token.mint);

  // Batch requests to avoid oversized URLs.
  for (let i = 0; i < mints.length; i += 50) {
    const batch = mints.slice(i, i + 50);

    const result = await coingeckoFetch<Record<string, TokenPrice>>(
      "/simple/token_price/solana",
      {
        contract_addresses: batch.join(","),
        vs_currencies: "usd",
        include_24hr_change: "true",
        include_last_updated_at: "true",
      },
    );

    Object.assign(prices, result);
  }

  if (solBalance > 0) {
    const sol = await coingeckoFetch<Record<string, TokenPrice>>(
      "/simple/price",
      {
        ids: "solana",
        vs_currencies: "usd",
        include_24hr_change: "true",
      },
    );

    const price = sol.solana?.usd ?? null;

    assets.push({
      id: "solana",
      mint: null,
      name: "Solana",
      symbol: "SOL",
      image: null,
      amount: solBalance,
      price,
      value: price !== null ? solBalance * price : null,
      change24h: sol.solana?.usd_24h_change ?? null,
      isXStock: false,
    });
  }

  for (const token of tokens) {
    const metadata = registryMap.get(token.mint);
    const market = prices[token.mint];

    const xStock = metadata ? xStockMap.get(metadata.id) : undefined;

    const price = market?.usd ?? null;

    assets.push({
      id: metadata?.id ?? null,
      mint: token.mint,
      name: metadata?.name ?? "Unknown Token",
      symbol: metadata?.symbol.toUpperCase() ?? "UNKNOWN",
      image: xStock?.image ?? null,
      amount: token.amount,
      price,
      value: price !== null ? token.amount * price : null,
      change24h: market?.usd_24h_change ?? null,
      isXStock:
        Boolean(xStock) ||
        metadata?.id.endsWith("-xstock") === true ||
        metadata?.id.endsWith("-xstocks") === true,
    });
  }

  assets.sort((a, b) => (b.value ?? -1) - (a.value ?? -1));

  const totalValue = assets.reduce((sum, asset) => sum + (asset.value ?? 0), 0);

  const xStocksValue = assets
    .filter((asset) => asset.isXStock)
    .reduce((sum, asset) => sum + (asset.value ?? 0), 0);

  const allocation = assets
    .filter((asset) => asset.value !== null && asset.value > 0)
    .map((asset) => ({
      name: asset.name,
      symbol: asset.symbol,
      value: asset.value!,
      percentage: totalValue > 0 ? (asset.value! / totalValue) * 100 : 0,
    }));

  return {
    assets,
    totalValue,
    xStocksValue,
    unpricedAssets: assets.filter((asset) => asset.price === null).length,
    allocation,
  };
}
