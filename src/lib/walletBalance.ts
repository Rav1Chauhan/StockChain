
import "server-only";

import {
  Connection,
  PublicKey,
} from "@solana/web3.js";

import { USDC_MINT } from "@/lib/jupiter";

export async function getWalletBalance(
  walletAddress: string
) {
  const rpcUrl = process.env.HELIUS_RPC_URL;

  if (!rpcUrl) {
    throw new Error("Helius RPC URL missing");
  }

  const connection = new Connection(
    rpcUrl,
    "confirmed"
  );

  const owner = new PublicKey(walletAddress);
  const mint = new PublicKey(USDC_MINT);

  const [lamports, tokenAccounts] =
    await Promise.all([
      connection.getBalance(owner),

      connection.getParsedTokenAccountsByOwner(
        owner,
        { mint }
      ),
    ]);

  let usdcRaw = BigInt(0);

  for (const account of tokenAccounts.value) {
    const info =
      account.account.data.parsed.info;

    if (
      info.mint !== USDC_MINT ||
      info.owner !== owner.toBase58() ||
      info.state !== "initialized"
    ) {
      continue;
    }

    usdcRaw += BigInt(
      info.tokenAmount.amount
    );
  }

  return {
    solLamports: lamports,
    solBalance: lamports / 1_000_000_000,

    usdcRaw: usdcRaw.toString(),
    usdcBalance: Number(usdcRaw) / 1_000_000,
  };
}
