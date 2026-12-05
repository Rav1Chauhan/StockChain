const BASE_URL =
  process.env.COINGECKO_BASE_URL || "https://pro-api.coingecko.com/api/v3";

export async function coingeckoFetch<T>(
  endpoint: string,
  params: Record<string, string> = {},
): Promise<T> {
  const apiKey = process.env.COINGECKO_API_KEY;

  if (!apiKey) {
    throw new Error("CoinGecko API key is missing");
  }

  const url = new URL(`${BASE_URL}${endpoint}`);

  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  const response = await fetch(url.toString(), {
    headers: {
      accept: "application/json",
      "x-cg-pro-api-key": apiKey,
    },
    next: { revalidate: 60 },
  });

  if (!response.ok) {
    throw new Error(`CoinGecko API error: ${response.status}`);
  }

  return response.json() as Promise<T>;
}
