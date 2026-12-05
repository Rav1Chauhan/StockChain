
"use client";

import dynamic from "next/dynamic";

const WalletMultiButton = dynamic(
  () =>
    import("@solana/wallet-adapter-react-ui").then(
      (mod) => mod.WalletMultiButton
    ),
  { ssr: false }
);

export default function WalletButton() {
  return (
    <WalletMultiButton
      style={{
        backgroundColor: "#10b981",
        color: "#000000",
        borderRadius: "12px",
        fontSize: "14px",
        fontWeight: 600,
        height: "44px",
      }}
    />
  );
}
