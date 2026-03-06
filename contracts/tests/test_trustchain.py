from __future__ import annotations

import pytest
from algosdk.encoding import decode_address
from beaker.client import ApplicationClient
from beaker.localnet import get_accounts, get_algod_client

from smart_contract import app, grant_issuer, issue_credential, revoke_credential, verify_credential


def issuer_key(address: str) -> bytes:
    return b"issuer:" + decode_address(address)


def credential_key(credential_id: int) -> bytes:
    return b"cred:" + credential_id.to_bytes(8, "big")


@pytest.fixture()
def app_context():
    algod_client = get_algod_client()
    accounts = get_accounts()
    admin = accounts[0]
    issuer = accounts[1]
    recipient = accounts[2]
    verifier = accounts[3]

    admin_client = ApplicationClient(
        client=algod_client,
        app=app,
        signer=admin.signer,
        sender=admin.address,
    )
    app_id, _, _ = admin_client.create()

    # User local state must exist before issueCredential updates user_credentials.
    recipient_client = ApplicationClient(
        client=algod_client,
        app=app,
        app_id=app_id,
        signer=recipient.signer,
        sender=recipient.address,
    )
    recipient_client.opt_in()

    yield {
        "algod": algod_client,
        "app_id": app_id,
        "admin": admin,
        "issuer": issuer,
        "recipient": recipient,
        "verifier": verifier,
        "admin_client": admin_client,
    }


def test_admin_can_grant_issuer_role(app_context):
    app_id = app_context["app_id"]
    admin_client = app_context["admin_client"]
    issuer = app_context["issuer"]

    admin_client.call(
        grant_issuer,
        account=issuer.address,
        boxes=[(app_id, issuer_key(issuer.address))],
    )

    global_state = admin_client.get_global_state()
    assert int(global_state["issuer_count"]) == 2


def test_non_issuer_cannot_issue(app_context):
    app_id = app_context["app_id"]
    recipient = app_context["recipient"]
    verifier = app_context["verifier"]

    verifier_client = ApplicationClient(
        client=app_context["algod"],
        app=app,
        app_id=app_id,
        signer=verifier.signer,
        sender=verifier.address,
    )

    with pytest.raises(Exception):
        verifier_client.call(
            issue_credential,
            recipient=recipient.address,
            credential_hash="hash-unauthorized",
            asset_id=1,
            boxes=[(app_id, credential_key(1))],
        )


def test_issue_verify_revoke_flow(app_context):
    app_id = app_context["app_id"]
    admin_client = app_context["admin_client"]
    issuer = app_context["issuer"]
    recipient = app_context["recipient"]
    verifier = app_context["verifier"]

    admin_client.call(
        grant_issuer,
        account=issuer.address,
        boxes=[(app_id, issuer_key(issuer.address))],
    )

    issuer_client = ApplicationClient(
        client=app_context["algod"],
        app=app,
        app_id=app_id,
        signer=issuer.signer,
        sender=issuer.address,
    )

    issue_result = issuer_client.call(
        issue_credential,
        recipient=recipient.address,
        credential_hash="credential-hash-001",
        asset_id=12345,
        boxes=[(app_id, issuer_key(issuer.address)), (app_id, credential_key(1))],
    )
    credential_id = int(issue_result.return_value)
    assert credential_id == 1

    verifier_client = ApplicationClient(
        client=app_context["algod"],
        app=app,
        app_id=app_id,
        signer=verifier.signer,
        sender=verifier.address,
    )
    verify_result = verifier_client.call(
        verify_credential,
        credential_id=credential_id,
        boxes=[(app_id, credential_key(credential_id))],
    )
    assert bool(verify_result.return_value) is True

    issuer_client.call(
        revoke_credential,
        credential_id=credential_id,
        boxes=[(app_id, issuer_key(issuer.address)), (app_id, credential_key(credential_id))],
    )
