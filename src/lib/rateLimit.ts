
import "server-only";

import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

export type RateLimitCategory =
  | "market"
  | "details"
  | "history"
  | "portfolio"
  | "liquidity"
  | "risk"
  | "quote"
  | "order"
  | "default";

const limits: Record<RateLimitCategory, number> = {
  market: 30,
  details: 30,
  history: 20,
  portfolio: 10,
  liquidity: 10,
  risk: 10,
  quote: 15,
  order: 5,
  default: 20,
};

let redis: Redis | undefined;

const limiters = new Map<RateLimitCategory, Ratelimit>();

function getRedis() {
  if (!redis) {
    redis = Redis.fromEnv();
  }

  return redis;
}

function getLimiter(category: RateLimitCategory) {
  const existing = limiters.get(category);

  if (existing) return existing;

  const limiter = new Ratelimit({
    redis: getRedis(),
    limiter: Ratelimit.slidingWindow(
      limits[category],
      "1 m",
    ),
    analytics: false,
    prefix: `stockchain:ratelimit:${category}`,
    timeout: 0,
  });

  limiters.set(category, limiter);

  return limiter;
}

export function getRateLimitCategory(
  pathname: string,
): RateLimitCategory {
  if (pathname === "/api/stocks") return "market";

  if (pathname === "/api/portfolio") return "portfolio";

  if (pathname === "/api/swap/quote") return "quote";

  if (pathname === "/api/swap/order") return "order";

  if (pathname.endsWith("/history")) return "history";

  if (pathname.endsWith("/liquidity")) return "liquidity";

  if (pathname.endsWith("/risk")) return "risk";

  if (pathname.startsWith("/api/stocks/")) return "details";

  return "default";
}

export async function checkRateLimit(
  identifier: string,
  category: RateLimitCategory,
) {
  return getLimiter(category).limit(identifier);
}
