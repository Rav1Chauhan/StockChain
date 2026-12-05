import "server-only";

import { Connection, PublicKey } from "@solana/web3.js";

const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";

const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

export async function inspectTokenRisk(mintAddress: string) {
  const rpcUrl = process.env.HELIUS_RPC_URL;

  if (!rpcUrl) {
    throw new Error("Helius RPC URL missing");
  }

  const connection = new Connection(rpcUrl, "confirmed");

  const mint = new PublicKey(mintAddress);

  const response = await connection.getParsedAccountInfo(mint);

  const account = response.value;

  if (!account) {
    throw new Error("Mint account not found");
  }

  const programId = account.owner.toBase58();

  if (programId !== TOKEN_PROGRAM && programId !== TOKEN_2022_PROGRAM) {
    throw new Error("Unsupported token program");
  }

  if (!("parsed" in account.data) || account.data.parsed.type !== "mint") {
    throw new Error("Invalid parsed mint account");
  }

  const info = account.data.parsed.info;

  const extensions = Array.isArray(info.extensions) ? info.extensions : [];

  const risks: {
    type: string;
    severity: "high" | "medium" | "info";
    title: string;
    description: string;
  }[] = [];

  if (info.mintAuthority) {
    risks.push({
      type: "mint_authority",
      severity: "medium",
      title: "Active Mint Authority",
      description: "An authorized entity can mint additional tokens.",
    });
  }

  if (info.freezeAuthority) {
    risks.push({
      type: "freeze_authority",
      severity: "high",
      title: "Active Freeze Authority",
      description: "An authorized entity can freeze token accounts.",
    });
  }

  for (const extension of extensions) {
    switch (extension.extension) {
      case "permanentDelegate":
        if (extension.state?.delegate) {
          risks.push({
            type: "permanent_delegate",
            severity: "high",
            title: "Permanent Delegate",
            description:
              "An authorized delegate may transfer or burn tokens without the holder's approval.",
          });
        }
        break;

      case "transferFeeConfig":
        risks.push({
          type: "transfer_fee",
          severity: "medium",
          title: "Transfer Fee Configuration",
          description: "Token transfers may incur additional fees.",
        });
        break;

      case "transferHook":
        risks.push({
          type: "transfer_hook",
          severity: extension.state?.programId ? "medium" : "info",
          title: extension.state?.programId
            ? "Active Transfer Hook"
            : "Inactive Transfer Hook",
          description: extension.state?.programId
            ? "Transfers execute additional program logic."
            : "No active transfer hook program is currently configured.",
        });
        break;

      case "defaultAccountState":
        risks.push({
          type: "default_account_state",
          severity:
            extension.state?.accountState === "frozen" ? "high" : "info",
          title: "Default Account State",
          description: `Default token account state: ${
            extension.state?.accountState ?? "unknown"
          }.`,
        });
        break;

      case "nonTransferable":
        risks.push({
          type: "non_transferable",
          severity: "high",
          title: "Non-transferable Token",
          description: "This token has transfer restrictions.",
        });
        break;

      case "pausableConfig":
        risks.push({
          type: "pausable_token",
          severity: extension.state?.paused
            ? "high"
            : extension.state?.authority
              ? "medium"
              : "info",
          title: extension.state?.paused
            ? "Token Currently Paused"
            : "Pausable Token Configuration",
          description: extension.state?.paused
            ? "Token operations are currently paused."
            : extension.state?.authority
              ? "An authorized entity can pause supported token operations."
              : "The token is not paused and no pause authority was reported.",
        });
        break;

      case "scaledUiAmountConfig":
        risks.push({
          type: "scaled_ui_amount",
          severity: "medium",
          title: "Scaled Token Amount",
          description:
            "Displayed token balances may differ from raw token amounts due to a configurable multiplier.",
        });
        break;

      case "confidentialTransferMint":
        risks.push({
          type: "confidential_transfer",
          severity: "info",
          title: "Confidential Transfer Configuration",
          description:
            "This mint contains confidential transfer configuration.",
        });
        break;

      case "metadataPointer":
        risks.push({
          type: "metadata_pointer",
          severity: "info",
          title: "Metadata Pointer",
          description: "The mint references a token metadata account.",
        });
        break;

      case "tokenMetadata":
        if (extension.state?.updateAuthority) {
          risks.push({
            type: "metadata_authority",
            severity: "info",
            title: "Metadata Update Authority",
            description: "An authorized entity can update token metadata.",
          });
        }
        break;

      default:
        risks.push({
          type: "unclassified_extension",
          severity: "info",
          title: "Unclassified Token Extension",
          description: `Detected extension: ${extension.extension}. Additional inspection may be required.`,
        });
        break;
    }
  }

  return {
    mint: mintAddress,

    tokenStandard:
      programId === TOKEN_2022_PROGRAM ? "Token-2022" : "SPL Token",

    programId,

    decimals: info.decimals,

    supply: info.supply,

    isInitialized: info.isInitialized,

    mintAuthority: info.mintAuthority ?? null,

    freezeAuthority: info.freezeAuthority ?? null,

    extensions,

    risks,

    riskSummary: {
      high: risks.filter((risk) => risk.severity === "high").length,

      medium: risks.filter((risk) => risk.severity === "medium").length,

      info: risks.filter((risk) => risk.severity === "info").length,
    },

    inspectedAt: new Date().toISOString(),

    source: "Solana on-chain mint account via Helius",
  };
}
