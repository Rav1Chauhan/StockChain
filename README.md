
# StockChain

### The Intelligence Layer for Tokenized Equities on Solana

StockChain is a Web3 financial intelligence platform that enables users to discover, analyze, and evaluate tokenized equities on Solana through real-time market data, on-chain liquidity analytics, wallet-based portfolio insights, token authority analysis, and pre-transaction security checks.

Built for the **CoinGecko API × Superteam Solana Hackathon — Consumer Track**.

[Live Application](https://stock-chain-ten.vercel.app/) | [GitHub Repository](https://github.com/Rav1Chauhan/StockChain)

---

## Overview

Tokenized equities are creating new opportunities for blockchain-based financial markets. However, understanding their liquidity, token authorities, portfolio exposure, and transaction risks remains challenging for everyday users.

StockChain brings these capabilities together in a unified, consumer-friendly interface.

### The Problem

- Fragmented tokenized equity market information.
- Limited visibility into on-chain liquidity.
- Difficulty understanding token authority permissions.
- Lack of transparent pre-transaction diagnostics.
- Complex portfolio tracking across tokenized assets.

### Our Solution

StockChain combines CoinGecko market intelligence with Solana blockchain data and Jupiter swap infrastructure to provide a comprehensive tokenized equity research and transaction preview experience.

---

## Key Features

### 1. Tokenized Equity Market Dashboard

- Discover tokenized equities from the xStocks ecosystem.
- View market prices, market capitalization, and trading volume.
- Monitor 24-hour price movements.
- Search and sort available assets.
- Explore historical price charts.

### 2. Market & Liquidity Intelligence

Powered by the CoinGecko Onchain API.

- Discover Solana liquidity pools.
- Analyze reported liquidity reserves and trading volume.
- Monitor pool transaction activity.
- Identify liquidity concentration across DEXs.
- Analyze SOL and USDC reference pairs.
- Display liquidity-related risk indicators.
- Explore individual pools through Solscan.

### 3. Portfolio Intelligence

- Connect a Solana wallet.
- Retrieve native SOL and SPL token balances.
- Support SPL Token and Token-2022 assets.
- Estimate portfolio value using CoinGecko pricing.
- Analyze asset allocation and tokenized equity exposure.
- Identify assets without available pricing data.
- Use RPC-reported UI balances for portfolio display.

### 4. Token Authority Intelligence

Inspect on-chain token mint configurations and Token-2022 extensions.

Supported risk indicators include:

- Mint authority.
- Freeze authority.
- Permanent delegate.
- Transfer fee configuration.
- Transfer hooks.
- Pausable token configuration.
- Default account state.
- Non-transferable tokens.
- Scaled UI amounts.
- Metadata update authority.

Risk indicators are categorized into high, medium, and informational severity levels.

These indicators describe token capabilities and permissions rather than proving malicious behavior.

### 5. Jupiter Swap Intelligence

- Generate indicative USDC-to-xStock swap quotes.
- Discover available routing information.
- Display estimated token output.
- Inspect reported price impact.
- Review quoted fees and slippage.
- Display minimum output amounts.
- Generate wallet-specific transaction previews for supported assets.

### 6. Transaction Security & Simulation

Before any potential transaction approval, StockChain provides:

- Required signer inspection.
- Fee payer identification.
- Recent blockhash validation.
- Address lookup table resolution.
- Token program identification.
- Associated token account reference checks.
- Wallet balance validation.
- Estimated network fee requirements.
- Transaction instruction inspection.
- RPC transaction simulation.
- Simulation logs and failure diagnostics.

Transactions are simulated without broadcasting.

**The current MVP is inspection-only. Transaction signing, execution, and broadcasting are intentionally disabled.**

### 7. Responsive User Experience

- Responsive market dashboard.
- Mobile-friendly asset details.
- Interactive price charts.
- Wallet portfolio visualization.
- Full-width transaction review.
- Dark financial dashboard interface.

---

## Supported Transaction Review Assets

Wallet-specific transaction review is currently supported for ten allowlisted Solana xStock assets.

| Asset | Symbol |
| --- | --- |
| Apple xStock | AAPLX |
| NVIDIA xStock | NVDAX |
| Tesla xStock | TSLAX |
| Microsoft xStock | MSFTX |
| Amazon xStock | AMZNX |
| Alphabet xStock | GOOGLX |
| Meta xStock | METAX |
| Coinbase xStock | COINX |
| Nasdaq xStock | QQQX |
| S&P 500 xStock | SPYX |

The asset registry contains Solana mint addresses and decimal configurations.

Supported mints are checked against on-chain mint information before wallet-specific transaction review.

Market discovery is not limited to these ten assets.

---

## System Architecture

```mermaid
flowchart TD
    U[User] --> UI[StockChain Next.js Frontend]
    UI --> W[Solana Wallet Adapter]
    W --> P[Phantom / Solflare]

    UI --> API[Next.js API Routes]
    API --> RL[Upstash Rate Limiting]

    RL --> CG[CoinGecko API]
    RL --> H[Helius Solana RPC]
    RL --> J[Jupiter Swap API V2]

    CG --> M[Market and Liquidity Data]
    H --> B[Wallet Balances]
    H --> T[Token Authority Analysis]
    J --> Q[Swap Quotes and Orders]

    Q --> V[Transaction Inspection]
    H --> V
    V --> S[RPC Simulation]

    M --> UI
    B --> UI
    T --> UI
    S --> UI
```

### Architecture Principles

- Server-side API integrations.
- Environment-based credential management.
- Separation of presentation and blockchain logic.
- Verified asset allowlisting.
- Transaction inspection before potential execution.
- Distributed API rate limiting.
- Non-custodial wallet connectivity.

---

## CoinGecko API Integration

CoinGecko is the primary market data and liquidity intelligence provider for StockChain.

| API Endpoint | Purpose |
| --- | --- |
| `/coins/markets` | Tokenized equity market discovery |
| `/coins/{id}` | Detailed asset information |
| `/coins/{id}/market_chart` | Historical price data |
| `/coins/list` | Token metadata and mint mapping |
| `/simple/price` | Native asset pricing |
| `/simple/token_price/solana` | Solana token valuation |
| `/onchain/networks/solana/tokens/{address}/pools` | On-chain liquidity analytics |

### Why CoinGecko?

CoinGecko enables StockChain to combine market-level financial data with on-chain liquidity information.

Rather than simply displaying token prices, StockChain uses this data to derive portfolio exposure, liquidity concentration, market activity, and risk indicators.

Market discovery uses cached responses to reduce unnecessary API requests.

---

## Solana Integration

Solana provides the blockchain infrastructure for wallet connectivity, token analysis, and transaction simulation.

StockChain uses:

- Solana Web3.js.
- Solana Wallet Adapter.
- Phantom and Solflare wallet adapters.
- Helius RPC.
- SPL Token and Token-2022 account inspection.
- Associated token account derivation.
- Versioned transaction deserialization.
- Address lookup table resolution.
- RPC transaction simulation.

StockChain reads on-chain data and inspects transactions generated by external swap infrastructure.

No custom on-chain program deployment is required for the current MVP.

---

## Jupiter Integration

StockChain integrates Jupiter Swap API V2 to generate indicative quotes and wallet-specific transaction orders.

```mermaid
flowchart TD
    A[Enter USDC Amount] --> B[Request Jupiter Quote]
    B --> C[Display Estimated Output]
    C --> D[Connect Wallet]
    D --> E[Generate Wallet-Specific Order]
    E --> F[Validate Supported Asset]
    F --> G[Inspect Transaction]
    G --> H[Validate Wallet Balances]
    H --> I[Simulate Transaction]
    I --> J[Display Security Diagnostics]
    J --> K[Inspection Complete]
    K --> L[Execution Disabled in MVP]
```

The application does not request transaction signatures or broadcast swap transactions in the current version.

---

## Technology Stack

| Category | Technology |
| --- | --- |
| Framework | Next.js 16.5 |
| Frontend | React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| Charts | Recharts |
| Icons | Lucide React |
| Blockchain | Solana |
| Blockchain SDK | Solana Web3.js |
| Wallet Integration | Solana Wallet Adapter |
| RPC Infrastructure | Helius |
| Market Data | CoinGecko API |
| Liquidity Data | CoinGecko Onchain API |
| Swap Infrastructure | Jupiter Swap API V2 |
| Validation | Zod |
| Rate Limiting | Upstash Redis |
| Deployment | Vercel |
| Version Control | Git & GitHub |

---

## Project Structure

```text
StockChain/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── portfolio/
│   │   │   ├── stocks/
│   │   │   │   └── [id]/
│   │   │   │       ├── history/
│   │   │   │       ├── liquidity/
│   │   │   │       └── risk/
│   │   │   └── swap/
│   │   │       ├── order/
│   │   │       └── quote/
│   │   ├── portfolio/
│   │   ├── stocks/[id]/
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── MarketIntelligence.tsx
│   │   ├── PortfolioAllocation.tsx
│   │   ├── PortfolioIntelligence.tsx
│   │   ├── PriceChart.tsx
│   │   ├── SwapPanel.tsx
│   │   ├── TokenRiskIntelligence.tsx
│   │   ├── TransactionReview.tsx
│   │   └── WalletButton.tsx
│   ├── data/
│   │   └── verified-xstocks.json
│   ├── hooks/
│   ├── lib/
│   │   ├── coingecko.ts
│   │   ├── jupiter.ts
│   │   ├── liquidity.ts
│   │   ├── portfolioValuation.ts
│   │   ├── rateLimit.ts
│   │   ├── supportedAssets.ts
│   │   ├── swapValidation.ts
│   │   ├── tokenRisk.ts
│   │   ├── transactionSecurity.ts
│   │   ├── transactionSimulation.ts
│   │   └── walletBalance.ts
│   ├── providers/
│   ├── types/
│   └── proxy.ts
├── .env.example
├── package.json
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js 20.9 or later.
- npm.
- Git.
- CoinGecko API credentials.
- Helius RPC endpoint.
- Jupiter API credentials.
- Upstash Redis database.
- Optional Solana wallet for portfolio and transaction review.

### Installation

Clone the repository:

```bash
git clone https://github.com/Rav1Chauhan/StockChain.git
cd StockChain
```

Install dependencies:

```bash
npm ci
```

Create the environment configuration:

```bash
cp .env.example .env.local
```

### Environment Variables

Configure `.env.local`:

```env
COINGECKO_API_KEY=
COINGECKO_BASE_URL=https://pro-api.coingecko.com/api/v3

HELIUS_RPC_URL=
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.mainnet-beta.solana.com

JUPITER_API_KEY=
JUPITER_BASE_URL=https://api.jup.ag/swap/v2

UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
```

| Variable | Description |
| --- | --- |
| `COINGECKO_API_KEY` | CoinGecko API credential |
| `COINGECKO_BASE_URL` | CoinGecko API base URL |
| `HELIUS_RPC_URL` | Server-side Solana RPC endpoint |
| `NEXT_PUBLIC_SOLANA_RPC_URL` | Browser-accessible Solana RPC |
| `JUPITER_API_KEY` | Jupiter API credential |
| `JUPITER_BASE_URL` | Jupiter Swap API base URL |
| `UPSTASH_REDIS_REST_URL` | Redis REST endpoint |
| `UPSTASH_REDIS_REST_TOKEN` | Redis authentication token |

Never commit `.env.local` or expose private API credentials through public environment variables.

### Run Locally

```bash
npm run dev
```

Open:

http://localhost:3000

### Production Build

```bash
npx tsc --noEmit
npm run lint
npm run build
npm run start
```

---

## Application API Reference

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/stocks` | Tokenized equity markets |
| GET | `/api/stocks/[id]` | Asset details |
| GET | `/api/stocks/[id]/history` | Historical prices |
| GET | `/api/stocks/[id]/liquidity` | Liquidity intelligence |
| GET | `/api/stocks/[id]/risk` | Token authority analysis |
| GET | `/api/portfolio` | Wallet portfolio |
| GET | `/api/swap/quote` | Indicative swap quote |
| POST | `/api/swap/order` | Wallet-specific transaction inspection |

### Example: Market Data

```bash
curl http://localhost:3000/api/stocks
```

### Example: NVIDIA Liquidity Intelligence

```bash
curl http://localhost:3000/api/stocks/nvidia-xstock/liquidity
```

### Example: Token Authority Intelligence

```bash
curl http://localhost:3000/api/stocks/nvidia-xstock/risk
```

### Example: Swap Quote

```bash
curl "http://localhost:3000/api/swap/quote?assetId=nvidia-xstock&amount=10"
```

### Example: Transaction Review

Replace `YOUR_PUBLIC_WALLET_ADDRESS` with a valid Solana public key.

```bash
curl -X POST http://localhost:3000/api/swap/order \
  -H "Content-Type: application/json" \
  -d '{
    "assetId": "nvidia-xstock",
    "amount": "10",
    "walletAddress": "YOUR_PUBLIC_WALLET_ADDRESS"
  }'
```

Transaction review returns inspection and simulation diagnostics without enabling execution.

---

## Security Design

StockChain incorporates multiple application-level safeguards:

- Server-side credential management.
- Zod request validation.
- Solana public key validation.
- Supported asset allowlisting.
- On-chain mint validation.
- Required signer inspection.
- Token account reference checks.
- Wallet balance validation.
- Transaction simulation.
- Distributed API rate limiting.
- No transaction signing or broadcasting in the MVP.

### API Rate Limiting

| Endpoint Category | Requests per Minute |
| --- | ---: |
| Market discovery | 30 |
| Asset details | 30 |
| Historical prices | 20 |
| Portfolio | 10 |
| Liquidity intelligence | 10 |
| Token risk analysis | 10 |
| Swap quotes | 15 |
| Transaction orders | 5 |

Rate limiting is implemented using Upstash Redis and Next.js request proxy infrastructure.

---

## Testing and Validation

The application has undergone:

- TypeScript compilation.
- ESLint validation.
- Optimized production builds.
- API endpoint testing.
- Solana wallet connectivity testing.
- Portfolio balance and valuation testing.
- On-chain mint configuration inspection.
- Transaction review testing for ten supported assets.
- RPC simulation failure diagnostics.
- API rate-limit testing.
- Desktop and mobile responsiveness checks.

The current build passes TypeScript and production compilation.

Simulation testing includes insufficient-balance and uninitialized-token-account scenarios.

Successful funded swap execution has not been demonstrated and is outside the current MVP scope.

---


## Screenshots

### 1. Tokenized Equity Market Dashboard

Discover tokenized equities, monitor market prices, trading volumes, and market movements using CoinGecko.

![StockChain Dashboard](screenshots/Dashboard.png)

### 2. Market Intelligence

Analyze on-chain liquidity, trading activity, DEX distribution, and liquidity concentration.

![Market Intelligence](screenshots/MarketIntelligence.png)

### 3. Liquidity Pool Explorer

Explore individual Solana liquidity pools, reported reserves, trading volumes, and transaction activity.

![Liquidity Pools](screenshots/LiquidityPool.png)

### 4. Token Authority Intelligence

Inspect Solana token authorities, Token-2022 extensions, and associated risk indicators.

![Token Authority Intelligence](screenshots/TokenAuthorityIntelligence.png)


---

## Demo

Live application:

https://stock-chain-ten.vercel.app/

A short project demonstration video will be added before final submission.

---

## Current Limitations

StockChain is a hackathon MVP and research interface.

- Swap execution is intentionally disabled.
- Transaction simulation does not guarantee future execution.
- Simulation is performed without signature verification.
- Structural transaction inspection is not a complete security audit.
- Liquidity analysis is limited to retrieved pool data.
- Reported liquidity reserves are not guaranteed executable market depth.
- Portfolio valuations are estimates based on available pricing.
- Token-2022 scaled UI amounts and raw swap units may differ.
- Token authority indicators do not establish issuer trustworthiness.
- API availability and rate limits depend on external providers.
- Some dependency audit findings remain unresolved.

Tokenized equities are not necessarily equivalent to direct ownership of underlying company shares.

Asset availability and trading eligibility may vary by jurisdiction.

StockChain does not provide brokerage, custody, or investment advisory services.

---

## Future Roadmap

- Expanded verified asset registry.
- Protocol-level liquidity concentration analysis.
- Improved scaled token amount normalization.
- More comprehensive transaction instruction validation.
- Enhanced portfolio risk analytics.
- Price and liquidity alerts.
- Historical portfolio performance.
- Secure transaction execution following additional testing and review.

---

## Hackathon

**Event:** CoinGecko API × Superteam Solana Hackathon

**Track:** Consumer

**Project:** StockChain

**Category:** Tokenized Equities, RWA, DeFi Intelligence

### Project Vision

Make tokenized equity markets easier to understand through transparent market data, accessible on-chain analytics, and security-aware transaction previews.

---

## Author

**Ravi Chauhan**

Blockchain & Web3 Developer

- [GitHub](https://github.com/Rav1Chauhan)
- [LinkedIn](https://www.linkedin.com/in/rav1chauhan/)
- [Portfolio](https://ravi-chauhan-portfolio.vercel.app/)

---

## Acknowledgments

- [CoinGecko](https://www.coingecko.com/en/api) — Market and on-chain data.
- [Solana](https://solana.com/) — Blockchain infrastructure.
- [Superteam](https://superteam.fun/) — Web3 ecosystem and community.
- [Helius](https://www.helius.dev/) — Solana RPC infrastructure.
- [Jupiter](https://jup.ag/) — Swap routing infrastructure.
- [xStocks](https://xstocks.com/) — Tokenized equity ecosystem.
- [Upstash](https://upstash.com/) — Rate-limiting infrastructure.
- [Vercel](https://vercel.com/) — Application hosting.

---

**StockChain — Understand the asset. Inspect the transaction. Explore tokenized markets with greater transparency.**
