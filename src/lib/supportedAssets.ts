
export const SUPPORTED_ASSETS = {
  "nvidia-xstock": {
    name: "NVIDIA xStock",
    symbol: "NVDAX",
    mint: "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh",
    decimals: 8,
  },
} as const;

export function getSupportedAsset(id: string) {
  if (!Object.hasOwn(SUPPORTED_ASSETS, id)) {
    return null;
  }

  return SUPPORTED_ASSETS[
    id as keyof typeof SUPPORTED_ASSETS
  ];
}
