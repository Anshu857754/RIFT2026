# TrustChain Smart Contract Audit & Refactor Notes

## Scope
- File audited: `contracts/smart_contract.py`
- Deployment flow audited: `contracts/deploy.py`
- Frontend contract client alignment: `frontend/lib/algorand.ts`

## Key Findings and Refactors
1. Access Control Was Single-Issuer Only
- Before: only one hardcoded issuer wallet could issue/revoke.
- After: role-based issuer management:
  - `grantIssuer(account)` admin-only
  - `revokeIssuer(account)` admin-only
  - `isIssuer(account)` view method
  - Admin remains implicit issuer.

2. Credential Storage Used Multi-Box Writes
- Before: 5 box writes per issuance (`owner/hash/asset/revoked/verified`).
- After: one packed credential box write:
  - Key: `cred:<credential_id>`
  - Value: `[owner][asset_id][revoked][verified][issuer][hash]`
- Outcome: fewer box operations and reduced transaction resource usage.

3. Missing Guard Rails
- Added strict assertions for:
  - caller role authorization
  - valid credential id range
  - recipient opted-in to app local state
  - hash length bounds
  - no duplicate issuer grants
  - no admin self-revoke from issuer role list
  - revoke only by original issuing issuer or admin
  - no verification of revoked credentials

4. Verifiability
- State is inspectable from explorer:
  - Global: `credential_count`, `issuer_address`, `issuer_count`
  - Local: `user_credentials`
  - Boxes: `issuer:*`, `cred:*`
- Added `getCredentialRaw()` ABI method for deterministic off-chain decoding.

## Deployment Output Improvements
- `deploy.py` now writes `deployment_output.json` with:
  - `app_id`
  - `app_address`
  - `create_tx_id`
  - AlgoExplorer app/account URLs
- Console output now includes:
  - `NEXT_PUBLIC_ALGORAND_APP_ID=<app_id>`

## Test Coverage Added
- Added tests in `contracts/tests/test_trustchain.py`:
  - admin can grant issuer role
  - non-issuer cannot issue
  - issue -> verify -> revoke happy path
- Designed for AlgoKit LocalNet / beaker localnet.
