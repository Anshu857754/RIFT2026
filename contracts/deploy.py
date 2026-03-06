from __future__ import annotations

import json
import os
from pathlib import Path

from algosdk import mnemonic
from algosdk.atomic_transaction_composer import AccountTransactionSigner
from algosdk.v2client import algod
from beaker.client import ApplicationClient

from smart_contract import app


def main() -> None:
    algod_client = algod.AlgodClient(
        os.getenv("ALGOD_TOKEN", ""),
        os.getenv("ALGOD_SERVER", "https://testnet-api.algonode.cloud"),
        os.getenv("ALGOD_PORT", ""),
    )

    deployer_mnemonic = os.environ["DEPLOYER_MNEMONIC"]
    deployer_private_key = mnemonic.to_private_key(deployer_mnemonic)
    deployer_address = mnemonic.to_public_key(deployer_mnemonic)
    signer = AccountTransactionSigner(deployer_private_key)

    app_client = ApplicationClient(
        client=algod_client,
        app=app,
        signer=signer,
        sender=deployer_address,
    )

    app_id, app_address, tx_id = app_client.create()
    output = {
        "app_id": app_id,
        "app_address": app_address,
        "create_tx_id": tx_id,
        "algoexplorer_app_url": f"https://testnet.algoexplorer.io/application/{app_id}",
        "algoexplorer_account_url": f"https://testnet.algoexplorer.io/address/{app_address}",
    }

    output_path = Path(__file__).resolve().parent / "deployment_output.json"
    output_path.write_text(json.dumps(output, indent=2), encoding="utf-8")

    print("TrustChain deployed successfully.")
    print(f"App ID: {app_id}")
    print(f"App Address: {app_address}")
    print(f"Create Txn ID: {tx_id}")
    print(f"Explorer App URL: {output['algoexplorer_app_url']}")
    print(f"Explorer Account URL: {output['algoexplorer_account_url']}")
    print(f"Set frontend env: NEXT_PUBLIC_ALGORAND_APP_ID={app_id}")


if __name__ == "__main__":
    main()
