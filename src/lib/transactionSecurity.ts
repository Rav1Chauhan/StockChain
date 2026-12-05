import "server-only";

import { Connection, PublicKey, VersionedTransaction } from "@solana/web3.js";

const TOKEN_PROGRAM_ID = new PublicKey(
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
);

const TOKEN_2022_PROGRAM_ID = new PublicKey(
  "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
);

const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey(
  "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
);

function deriveAssociatedTokenAddress(
  owner: PublicKey,
  mint: PublicKey,
  tokenProgram: PublicKey,
): PublicKey {
  const [address] = PublicKey.findProgramAddressSync(
    [owner.toBuffer(), tokenProgram.toBuffer(), mint.toBuffer()],
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );

  return address;
}

export async function inspectTransactionSecurity(
  serializedTransaction: string,
  walletAddress: string,
  inputMint: string,
  outputMint: string,
) {
  const rpcUrl = process.env.HELIUS_RPC_URL;

  if (!rpcUrl) {
    throw new Error("Helius RPC URL missing");
  }

  const connection = new Connection(rpcUrl, "confirmed");

  const wallet = new PublicKey(walletAddress);

  const transaction = VersionedTransaction.deserialize(
    Buffer.from(serializedTransaction, "base64"),
  );

  const message = transaction.message;

  const lookupTables = await Promise.all(
    message.addressTableLookups.map(async (lookup) => {
      const result = await connection.getAddressLookupTable(lookup.accountKey);

      if (!result.value) {
        throw new Error("Address lookup table unavailable");
      }

      return result.value;
    }),
  );

  const accountKeys = message.getAccountKeys({
    addressLookupTableAccounts: lookupTables,
  });

  const instructions = message.compiledInstructions.map(
    (instruction, index) => {
      const program = accountKeys.get(instruction.programIdIndex);

      if (!program) {
        throw new Error("Invalid program index");
      }

      return {
        index,
        programId: program.toBase58(),

        accounts: instruction.accountKeyIndexes.map((accountIndex) => {
          const account = accountKeys.get(accountIndex);

          if (!account) {
            throw new Error("Invalid account index");
          }

          return {
            address: account.toBase58(),

            isSigner: message.isAccountSigner(accountIndex),

            isWritable: message.isAccountWritable(accountIndex),
          };
        }),

        dataLength: instruction.data.length,

        dataHex: Buffer.from(instruction.data).toString("hex"),

        dataBase64: Buffer.from(instruction.data).toString("base64"),
      };
    },
  );

  const signers = message.staticAccountKeys.slice(
    0,
    message.header.numRequiredSignatures,
  );

  const walletSignerIndex = signers.findIndex((signer) =>
    signer.equals(wallet),
  );

  const blockhashCheck = await connection.isBlockhashValid(
    message.recentBlockhash,
    {
      commitment: "confirmed",
    },
  );

  const programIds = [
    ...new Set(instructions.map((instruction) => instruction.programId)),
  ];

  const inputMintKey = new PublicKey(inputMint);
  const outputMintKey = new PublicKey(outputMint);

  const [inputMintInfo, outputMintInfo] = await Promise.all([
    connection.getAccountInfo(inputMintKey),
    connection.getAccountInfo(outputMintKey),
  ]);

  if (!inputMintInfo || !outputMintInfo) {
    throw new Error("Token mint unavailable");
  }

  const supportedTokenPrograms = [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID];

  for (const mintInfo of [inputMintInfo, outputMintInfo]) {
    if (
      !supportedTokenPrograms.some((program) => program.equals(mintInfo.owner))
    ) {
      throw new Error("Unsupported token program");
    }
  }

  const expectedInputATA = deriveAssociatedTokenAddress(
    wallet,
    inputMintKey,
    inputMintInfo.owner,
  );

  const expectedOutputATA = deriveAssociatedTokenAddress(
    wallet,
    outputMintKey,
    outputMintInfo.owner,
  );

  const transactionAccounts = new Set(
    instructions.flatMap((instruction) =>
      instruction.accounts.map((account) => account.address),
    ),
  );

  const tokenAccountChecks = {
    inputTokenProgram: inputMintInfo.owner.toBase58(),

    outputTokenProgram: outputMintInfo.owner.toBase58(),

    expectedInputATA: expectedInputATA.toBase58(),

    expectedOutputATA: expectedOutputATA.toBase58(),

    inputATAReferenced: transactionAccounts.has(expectedInputATA.toBase58()),

    outputATAReferenced: transactionAccounts.has(expectedOutputATA.toBase58()),
  };

  return {
    walletIsRequiredSigner: walletSignerIndex >= 0,

    walletSignerIndex,

    blockhashValid: blockhashCheck.value,

    feePayer: message.staticAccountKeys[0].toBase58(),

    programIds,
    tokenAccountChecks,
    instructionCount: instructions.length,

    instructions,

    structuralChecksPassed:
      walletSignerIndex >= 0 && blockhashCheck.value && instructions.length > 0,

    // Full semantic validation is still pending.
    executionApproved: false,
  };
}
