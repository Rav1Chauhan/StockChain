
import "server-only";
import { coingeckoFetch } from "@/lib/coingecko";

const REFERENCE_TOKENS = new Set([
  "solana_So11111111111111111111111111111111111111112",
  "solana_EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
]);

interface Pool {
  id: string;
  attributes: {
    name: string;
    address: string;
    reserve_in_usd: string | null;
    token_price_usd: string | null;
    volume_usd?: { h24?: string };
    price_change_percentage?: { h24?: string };
    transactions?: {
      h24?: {
        buys: number;
        sells: number;
      };
    };
  };
  relationships: {
    base_token: { data: { id: string } };
    quote_token: { data: { id: string } };
    dex: { data: { id: string } };
  };
}

interface PoolResponse {
  data: Pool[];
}

function numeric(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

export async function analyzeLiquidity(mint: string) {
  const response = await coingeckoFetch<PoolResponse>(
    `/onchain/networks/solana/tokens/${encodeURIComponent(mint)}/pools`,
    { page: "1" }
  );

  const tokenId = `solana_${mint}`;

  const uniquePools = Array.from(
    new Map(
      response.data.map((pool) => [pool.id, pool])
    ).values()
  );

  const pools = uniquePools
    .filter((pool) => {
      const base = pool.relationships.base_token.data.id;
      const quote = pool.relationships.quote_token.data.id;

      return base === tokenId || quote === tokenId;
    })
    .map((pool) => {
      const a = pool.attributes;

      const base = pool.relationships.base_token.data.id;
      const quote = pool.relationships.quote_token.data.id;

      const counterToken = base === tokenId ? quote : base;

      const transactions = a.transactions?.h24;

      return {
        id: pool.id,
        name: a.name,
        address: a.address,
        dex: pool.relationships.dex.data.id,
        liquidity: numeric(a.reserve_in_usd),
        volume24h: numeric(a.volume_usd?.h24),
        price: numeric(a.token_price_usd),
        change24h: numeric(
          a.price_change_percentage?.h24
        ),
        transactions24h: transactions
          ? transactions.buys + transactions.sells
          : null,
        referencePair: REFERENCE_TOKENS.has(counterToken),
      };
    })
    .sort(
      (a, b) => (b.liquidity ?? -1) - (a.liquidity ?? -1)
    );

  const totalLiquidity = pools.reduce(
    (sum, pool) => sum + (pool.liquidity ?? 0),
    0
  );

  const totalVolume24h = pools.reduce(
    (sum, pool) => sum + (pool.volume24h ?? 0),
    0
  );

  const transactions24h = pools.reduce(
    (sum, pool) => sum + (pool.transactions24h ?? 0),
    0
  );

  const referenceLiquidity = pools
    .filter((pool) => pool.referencePair)
    .reduce(
      (sum, pool) => sum + (pool.liquidity ?? 0),
      0
    );

  const dexMap = new Map<string, number>();

  for (const pool of pools) {
    dexMap.set(
      pool.dex,
      (dexMap.get(pool.dex) ?? 0) +
        (pool.liquidity ?? 0)
    );
  }

  const dexDistribution = Array.from(dexMap.entries())
    .map(([dex, liquidity]) => ({
      dex,
      liquidity,
      percentage:
        totalLiquidity > 0
          ? (liquidity / totalLiquidity) * 100
          : 0,
    }))
    .sort((a, b) => b.liquidity - a.liquidity);

  const largestPoolShare =
    totalLiquidity > 0
      ? ((pools[0]?.liquidity ?? 0) / totalLiquidity) * 100
      : null;

  const referencePairShare =
    totalLiquidity > 0
      ? (referenceLiquidity / totalLiquidity) * 100
      : null;

  const indicators: {
    title: string;
    severity: "info" | "caution";
    description: string;
  }[] = [];

  if (pools.length === 0) {
    indicators.push({
      title: "No tracked pools",
      severity: "caution",
      description:
        "No pools were returned by the data provider.",
    });
  }

  if (pools.length > 0 && totalLiquidity < 50000) {
    indicators.push({
      title: "Limited tracked liquidity",
      severity: "caution",
      description:
        "Reported pool reserves are below $50,000.",
    });
  }

  if (largestPoolShare !== null && largestPoolShare > 60) {
    indicators.push({
      title: "Liquidity concentration",
      severity: "caution",
      description:
        "More than 60% of tracked liquidity is concentrated in one pool.",
    });
  }

  if (referencePairShare !== null && referencePairShare < 50) {
    indicators.push({
      title: "Alternative trading pairs",
      severity: "caution",
      description:
        "Less than half of tracked liquidity is in direct SOL or USDC pairs.",
    });
  }

  if (pools.some((pool) => pool.liquidity === null)) {
    indicators.push({
      title: "Incomplete liquidity data",
      severity: "caution",
      description:
        "Some pool reserve values are unavailable.",
    });
  }

  indicators.push({
    title: "Execution price may differ",
    severity: "info",
    description:
      "Pool reserves do not guarantee executable liquidity or low slippage.",
  });

  return {
    mint,
    network: "solana",
    poolCount: pools.length,
    totalLiquidity,
    totalVolume24h,
    transactions24h,
    referenceLiquidity,
    referencePairShare,
    largestPoolShare,
    dexDistribution,
    indicators,
    pools,
    coverage: "First page of CoinGecko tracked pools",
    fetchedAt: new Date().toISOString(),
  };
}
