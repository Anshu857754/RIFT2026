# TrustChain

Decentralized identity and credential verification platform built on Algorand.

## Problem Statement
Traditional credential verification is fragmented, slow, and vulnerable to forgery. Universities and organizations need a tamper-proof way to issue credentials, while verifiers need instant authenticity checks.

## Solution
TrustChain issues verifiable credentials on **Algorand Testnet** as:
- Smart-contract anchored credential records
- NFT-like certificates using **Algorand Standard Assets (ASA)**

Any verifier can validate credentials from immutable on-chain state.

## Architecture
- Smart Contract Layer (`/contracts`)
  - Beaker + PyTEAL application
  - Methods: `grantIssuer()`, `revokeIssuer()`, `isIssuer()`, `issueCredential()`, `verifyCredential()`, `revokeCredential()`
  - Global State: `credential_count`, `issuer_address`, `issuer_count`
  - Local State: `user_credentials`
  - Box storage:
    - Issuer role box: `issuer:<address_bytes>`
    - Packed credential box: `cred:<credential_id>`
  - Packed credential layout:
    - `[owner(32)][asset_id(8)][revoked(1)][verified(1)][issuer(32)][hash(variable)]`
- Frontend Layer (`/frontend`)
  - Next.js 14 + TypeScript + TailwindCSS
  - Pera Wallet integration
  - Algorand SDK contract interactions
  - Three.js animated blockchain visualization

## Tech Stack
- Blockchain: Algorand Testnet, AlgoKit-compatible Beaker/PyTEAL
- Smart Contract: Python, PyTEAL, Beaker
- Frontend: Next.js 14, TypeScript, TailwindCSS, Framer Motion, Three.js
- Wallet: Pera Wallet
- Deployment: Vercel

## App ID
- `ALGOD APP ID`: `__REPLACE_WITH_DEPLOYED_APP_ID__`

## Project Structure
```text
client3/
├─ contracts/
│  ├─ smart_contract.py
│  ├─ deploy.py
│  └─ requirements.txt
├─ frontend/
│  ├─ components/
│  │  ├─ BlockchainHeroCanvas.tsx
│  │  ├─ GlowingCard.tsx
│  │  ├─ Layout.tsx
│  │  └─ WalletButton.tsx
│  ├─ lib/
│  │  ├─ algorand.ts
│  │  └─ wallet-context.tsx
│  ├─ pages/
│  │  ├─ _app.tsx
│  │  ├─ dashboard.tsx
│  │  ├─ index.tsx
│  │  ├─ issue.tsx
│  │  └─ verify.tsx
│  ├─ styles/
│  │  └─ globals.css
│  ├─ utils/
│  │  └─ encoding.ts
│  ├─ .env.example
│  ├─ next.config.js
│  ├─ package.json
│  ├─ postcss.config.js
│  ├─ tailwind.config.ts
│  ├─ tsconfig.json
│  └─ vercel.json
└─ README.md
```

## Installation
### 1. Smart Contract
```bash
cd contracts
python -m venv .venv
. .venv/Scripts/activate
pip install -r requirements.txt
```

Set environment variables:
```bash
set ALGOD_SERVER=https://testnet-api.algonode.cloud
set ALGOD_PORT=
set ALGOD_TOKEN=
set DEPLOYER_MNEMONIC=your_25_word_mnemonic
```

Build/export and deploy:
```bash
python smart_contract.py
python deploy.py
```

Deployment writes `contracts/deployment_output.json` and prints:
- App ID
- App address
- Testnet AlgoExplorer links
- `NEXT_PUBLIC_ALGORAND_APP_ID=...` for frontend env update

### 1.1 Contract Unit Tests (AlgoKit LocalNet)
Start localnet:
```bash
algokit localnet start
```

Run tests:
```bash
cd contracts
pytest -q
```

### 2. Frontend
```bash
cd frontend
npm install
copy .env.example .env.local
```

Update `.env.local`:
```bash
NEXT_PUBLIC_ALGOD_SERVER=https://testnet-api.algonode.cloud
NEXT_PUBLIC_ALGOD_PORT=
NEXT_PUBLIC_ALGOD_TOKEN=
NEXT_PUBLIC_ALGORAND_APP_ID=123456789
```

Run:
```bash
npm run dev
```

Build for production:
```bash
npm run build
```

## Usage Guide
1. Connect Pera Wallet on homepage.
2. Go to **Issue Credential**:
   - Fill recipient + credential details.
   - Mint ASA certificate.
   - Write credential record on-chain.
3. Open **Dashboard** to view credentials and statuses.
4. Open **Verify** page and enter credential ID to validate or submit verification transaction.

## Verifiability on Testnet Explorer
After deployment, inspect:
- Global keys (`credential_count`, `issuer_address`, `issuer_count`)
- Account local state (`user_credentials`) for opted-in wallets
- Application boxes (`issuer:*`, `cred:*`)

## Deployment (Vercel)
1. Import `frontend/` as Vercel project.
2. Add `NEXT_PUBLIC_*` environment variables.
3. Deploy with default build command (`npm run build`).

## Team Members
- Member 1: `Name / Role`
- Member 2: `Name / Role`
- Member 3: `Name / Role`

## Screenshots
- `[Homepage Hero Placeholder]`
- `[Dashboard Placeholder]`
- `[Issue Credential Placeholder]`
- `[Verification Placeholder]`
