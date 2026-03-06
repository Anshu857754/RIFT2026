import pyteal as pt
from beaker import Application, GlobalStateValue, LocalStateValue


class TrustChainState:
    credential_count = GlobalStateValue(
        stack_type=pt.TealType.uint64,
        default=pt.Int(0),
        descr="Total credentials issued",
    )
    issuer_address = GlobalStateValue(
        stack_type=pt.TealType.bytes,
        descr="Admin wallet that manages issuer roles",
    )
    issuer_count = GlobalStateValue(
        stack_type=pt.TealType.uint64,
        default=pt.Int(0),
        descr="Current number of issuer-role accounts",
    )
    user_credentials = LocalStateValue(
        stack_type=pt.TealType.uint64,
        default=pt.Int(0),
        descr="Credential count linked to this opted-in user",
    )


app = Application("TrustChain", state=TrustChainState())


def _issuer_key(address):
    return pt.Concat(pt.Bytes("issuer:"), address)


def _credential_key(credential_id):
    return pt.Concat(pt.Bytes("cred:"), pt.Itob(credential_id))


def _assert_admin():
    return pt.Assert(pt.Txn.sender() == app.state.issuer_address.get())


def _is_issuer(address):
    issuer_box = pt.App.box_get(_issuer_key(address))
    return pt.If(address == app.state.issuer_address.get()).Then(pt.Int(1)).Else(
        pt.Seq(
            issuer_box,
            pt.If(pt.And(issuer_box.hasValue(), pt.Btoi(issuer_box.value()) == pt.Int(1)))
            .Then(pt.Int(1))
            .Else(pt.Int(0)),
        )
    )


@app.create(bare=True)
def create():
    # Creator becomes admin + first issuer.
    return pt.Seq(
        app.state.issuer_address.set(pt.Txn.sender()),
        app.state.credential_count.set(pt.Int(0)),
        app.state.issuer_count.set(pt.Int(1)),
    )


@app.opt_in
def opt_in():
    return app.state.user_credentials.set(pt.Int(0))


@app.external(name="grantIssuer")
def grant_issuer(account: pt.abi.Account):
    issuer_box = pt.App.box_get(_issuer_key(account.address()))
    return pt.Seq(
        _assert_admin(),
        pt.Assert(account.address() != app.state.issuer_address.get()),
        issuer_box,
        pt.Assert(pt.Not(issuer_box.hasValue())),
        pt.App.box_put(_issuer_key(account.address()), pt.Itob(pt.Int(1))),
        app.state.issuer_count.set(app.state.issuer_count.get() + pt.Int(1)),
    )


@app.external(name="revokeIssuer")
def revoke_issuer(account: pt.abi.Account):
    issuer_box = pt.App.box_get(_issuer_key(account.address()))
    return pt.Seq(
        _assert_admin(),
        pt.Assert(account.address() != app.state.issuer_address.get()),
        issuer_box,
        pt.Assert(issuer_box.hasValue()),
        pt.Pop(pt.App.box_delete(_issuer_key(account.address()))),
        app.state.issuer_count.set(app.state.issuer_count.get() - pt.Int(1)),
    )


@app.external(name="isIssuer")
def is_issuer(account: pt.abi.Account, *, output: pt.abi.Bool):
    issuer_box = pt.App.box_get(_issuer_key(account.address()))
    return pt.Seq(
        pt.If(account.address() == app.state.issuer_address.get())
        .Then(output.set(pt.Int(1)))
        .Else(
            pt.Seq(
                issuer_box,
                output.set(pt.And(issuer_box.hasValue(), pt.Btoi(issuer_box.value()) == pt.Int(1))),
            )
        ),
    )


@app.external(name="issueCredential")
def issue_credential(
    recipient: pt.abi.Account,
    credential_hash: pt.abi.String,
    asset_id: pt.abi.Uint64,
    *,
    output: pt.abi.Uint64,
):
    new_id = pt.ScratchVar(pt.TealType.uint64)
    payload = pt.ScratchVar(pt.TealType.bytes)

    return pt.Seq(
        pt.Assert(_is_issuer(pt.Txn.sender())),
        pt.Assert(pt.App.optedIn(recipient.address(), pt.Global.current_application_id())),
        pt.Assert(pt.Len(credential_hash.get()) > pt.Int(0)),
        pt.Assert(pt.Len(credential_hash.get()) <= pt.Int(128)),
        # Fee optimization: one packed box write instead of multiple metadata boxes.
        # [owner(32)][asset_id(8)][revoked(1)][verified(1)][issuer(32)][hash(variable bytes)]
        new_id.store(app.state.credential_count.get() + pt.Int(1)),
        app.state.credential_count.set(new_id.load()),
        payload.store(
            pt.Concat(
                recipient.address(),
                pt.Itob(asset_id.get()),
                pt.Bytes("\x00"),
                pt.Bytes("\x00"),
                pt.Txn.sender(),
                credential_hash.get(),
            )
        ),
        pt.App.box_put(_credential_key(new_id.load()), payload.load()),
        app.state.user_credentials[recipient.address()].set(
            app.state.user_credentials[recipient.address()].get() + pt.Int(1)
        ),
        output.set(new_id.load()),
    )


@app.external(name="verifyCredential")
def verify_credential(credential_id: pt.abi.Uint64, *, output: pt.abi.Bool):
    credential_box = pt.App.box_get(_credential_key(credential_id.get()))
    current = pt.ScratchVar(pt.TealType.bytes)
    return pt.Seq(
        pt.Assert(credential_id.get() > pt.Int(0)),
        pt.Assert(credential_id.get() <= app.state.credential_count.get()),
        credential_box,
        pt.Assert(credential_box.hasValue()),
        current.store(credential_box.value()),
        pt.Assert(pt.GetByte(current.load(), pt.Int(40)) == pt.Int(0)),
        pt.App.box_put(
            _credential_key(credential_id.get()),
            pt.Concat(
                pt.Extract(current.load(), pt.Int(0), pt.Int(41)),
                pt.Bytes("\x01"),
                pt.Suffix(current.load(), pt.Int(42)),
            ),
        ),
        output.set(pt.Int(1)),
    )


@app.external(name="revokeCredential")
def revoke_credential(credential_id: pt.abi.Uint64):
    credential_box = pt.App.box_get(_credential_key(credential_id.get()))
    current = pt.ScratchVar(pt.TealType.bytes)
    issuer_in_record = pt.ScratchVar(pt.TealType.bytes)
    return pt.Seq(
        pt.Assert(_is_issuer(pt.Txn.sender())),
        pt.Assert(credential_id.get() > pt.Int(0)),
        pt.Assert(credential_id.get() <= app.state.credential_count.get()),
        credential_box,
        pt.Assert(credential_box.hasValue()),
        current.store(credential_box.value()),
        issuer_in_record.store(pt.Extract(current.load(), pt.Int(42), pt.Int(32))),
        pt.Assert(
            pt.Or(
                pt.Txn.sender() == issuer_in_record.load(),
                pt.Txn.sender() == app.state.issuer_address.get(),
            )
        ),
        pt.Assert(pt.GetByte(current.load(), pt.Int(40)) == pt.Int(0)),
        pt.App.box_put(
            _credential_key(credential_id.get()),
            pt.Concat(
                pt.Extract(current.load(), pt.Int(0), pt.Int(40)),
                pt.Bytes("\x01"),
                pt.Suffix(current.load(), pt.Int(41)),
            ),
        ),
    )


@app.external(name="getCredentialRaw")
def get_credential_raw(credential_id: pt.abi.Uint64, *, output: pt.abi.DynamicBytes):
    credential_box = pt.App.box_get(_credential_key(credential_id.get()))
    return pt.Seq(
        pt.Assert(credential_id.get() > pt.Int(0)),
        pt.Assert(credential_id.get() <= app.state.credential_count.get()),
        credential_box,
        pt.Assert(credential_box.hasValue()),
        output.set(credential_box.value()),
    )


if __name__ == "__main__":
    app.build().export("./artifacts")
