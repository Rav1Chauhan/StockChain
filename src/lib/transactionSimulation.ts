
import "server-only";

import {
  Connection,
  VersionedTransaction,
} from "@solana/web3.js";

export async function simulateSwapTransaction(
  serializedTransaction: string
) {
  const rpcUrl = process.env.HELIUS_RPC_URL;

  if (!rpcUrl) {
    throw new Error("Helius RPC URL missing");
  }

  const connection = new Connection(
    rpcUrl,
    "confirmed"
  );

  const transaction =
    VersionedTransaction.deserialize(
      Buffer.from(
        serializedTransaction,
        "base64"
      )
    );

  try {
    const result =
      await connection.simulateTransaction(
        transaction,
        {
          sigVerify: false,
          replaceRecentBlockhash: false,
          commitment: "confirmed",
          innerInstructions: true,
        }
      );

    const simulation = result.value;

    return {
      attempted: true,

      success: simulation.err === null,

      error: simulation.err,

      logs: simulation.logs ?? [],

      unitsConsumed:
        simulation.unitsConsumed ?? null,

      innerInstructionCount:
        simulation.innerInstructions?.length ??
        null,

      simulatedAt: new Date().toISOString(),

      signatureVerification: false,

      executionApproved: false,
    };
  } catch {
    return {
      attempted: true,
      success: false,
      error: "Simulation RPC request failed",
      logs: [],
      unitsConsumed: null,
      innerInstructionCount: null,
      simulatedAt: new Date().toISOString(),
      signatureVerification: false,
      executionApproved: false,
    };
  }
}
