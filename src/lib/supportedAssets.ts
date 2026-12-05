
import "server-only";

import verifiedAssets from "@/data/verified-xstocks.json";

export interface SupportedAsset {
  name: string;
  symbol: string;
  mint: string;
  decimals: number;
}

export const SUPPORTED_ASSETS: Readonly<
  Record<string, SupportedAsset>
> = Object.freeze(verifiedAssets);

export function getSupportedAsset(
  id: string,
): SupportedAsset | null {
  if (
    !Object.prototype.hasOwnProperty.call(
      SUPPORTED_ASSETS,
      id,
    )
  ) {
    return null;
  }

  return SUPPORTED_ASSETS[id];
}

export function getSupportedAssets() {
  return Object.entries(SUPPORTED_ASSETS).map(
    ([id, asset]) => ({
      id,
      ...asset,
    }),
  );
}
