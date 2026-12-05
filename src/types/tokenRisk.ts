
export interface TokenRisk {
  type: string;
  severity: "high" | "medium" | "info";
  title: string;
  description: string;
}

export interface TokenExtension {
  extension: string;
  state?: Record<string, unknown>;
}

export interface TokenRiskData {
  mint: string;
  tokenStandard: string;
  programId: string;
  decimals: number;
  supply: string;
  isInitialized: boolean;

  mintAuthority: string | null;
  freezeAuthority: string | null;

  extensions: TokenExtension[];
  risks: TokenRisk[];

  riskSummary: {
    high: number;
    medium: number;
    info: number;
  };

  inspectedAt: string;
  source: string;
}

