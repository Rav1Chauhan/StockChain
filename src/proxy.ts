
import { NextRequest, NextResponse } from "next/server";

import {
  checkRateLimit,
  getRateLimitCategory,
} from "@/lib/rateLimit";

function getClientIdentifier(request: NextRequest): string {
  if (process.env.VERCEL === "1") {
    const forwarded = request.headers.get(
      "x-vercel-forwarded-for",
    );

    return forwarded?.split(",")[0]?.trim() || "unknown";
  }

  // Shared identifier for local development.
  return "local-development";
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  const category = getRateLimitCategory(pathname);

  const identifier = getClientIdentifier(request);

  try {
    const result = await checkRateLimit(
      identifier,
      category,
    );

    const headers = {
      "X-RateLimit-Limit": String(result.limit),
      "X-RateLimit-Remaining": String(result.remaining),
      "X-RateLimit-Reset": String(
        Math.ceil(result.reset / 1000),
      ),
    };

    if (!result.success) {
      const retryAfter = Math.max(
        1,
        Math.ceil((result.reset - Date.now()) / 1000),
      );

      return NextResponse.json(
        {
          success: false,
          error: "Too many requests. Please try again later.",
          retryAfter,
        },
        {
          status: 429,
          headers: {
            ...headers,
            "Retry-After": String(retryAfter),
            "Cache-Control": "no-store",
          },
        },
      );
    }

    const response = NextResponse.next();

    for (const [key, value] of Object.entries(headers)) {
      response.headers.set(key, value);
    }

    return response;
  } catch {
    console.error("StockChain rate limiter unavailable");

    return NextResponse.json(
      {
        success: false,
        error: "Service temporarily unavailable.",
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": "10",
        },
      },
    );
  }
}

export const config = {
  matcher: "/api/:path*",
};
