
import "server-only";

import {
  PublicKey,
  VersionedTransaction,
} from "@solana/web3.js";

export function inspectSwapTransaction(
  serializedTransaction: string,
  walletAddress: string
) {
  const wallet = new PublicKey(walletAddress);

  const transaction =
    VersionedTransaction.deserialize(
      Buffer.from(serializedTransaction, "base64")
    );

  const message = transaction.message;

  const requiredSignatures =
    message.header.numRequiredSignatures;

  const signers = message.staticAccountKeys
    .slice(0, requiredSignatures)
    .map((key) => key.toBase58());

  if (!signers.includes(wallet.toBase58())) {
    throw new Error(
      "Connected wallet is not a required signer"
    );
  }

  if (
    transaction.signatures.length !== requiredSignatures
  ) {
    throw new Error("Invalid signature count");
  }

  return {
    version: transaction.version,
    feePayer:
      message.staticAccountKeys[0].toBase58(),

    requiredSignatures,
    signers,

    walletSignerIndex:
      signers.indexOf(wallet.toBase58()),

    instructionCount:
      message.compiledInstructions.length,

    recentBlockhash:
      message.recentBlockhash,

    addressLookupTableCount:
      message.addressTableLookups.length,
  };
}
