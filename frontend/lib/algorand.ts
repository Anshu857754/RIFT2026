import algosdk, { ABIContract, ABIMethod, AtomicTransactionComposer, TransactionSigner } from "algosdk";
import { base64ToBytes, utf8FromBytes } from "@/utils/encoding";

export type CredentialRecord = {
  id: number;
  owner: string;
  issuedBy: string;
  credentialHash: string;
  assetId: number;
  revoked: boolean;
  verified: boolean;
};

export type GlobalState = {
  credentialCount: number;
  issuerAddress: string;
};

const ALGOD_SERVER = process.env.NEXT_PUBLIC_ALGOD_SERVER ?? "https://testnet-api.algonode.cloud";
const ALGOD_PORT = process.env.NEXT_PUBLIC_ALGOD_PORT ?? "";
const ALGOD_TOKEN = process.env.NEXT_PUBLIC_ALGOD_TOKEN ?? "";
export const APP_ID = Number(process.env.NEXT_PUBLIC_ALGORAND_APP_ID ?? "0");

const algod = new algosdk.Algodv2(ALGOD_TOKEN, ALGOD_SERVER, ALGOD_PORT);
const encoder = new TextEncoder();

const trustChainABI = new ABIContract({
  name: "TrustChain",
  methods: [
    {
      name: "issueCredential",
      args: [
        { type: "account", name: "recipient" },
        { type: "string", name: "credential_hash" },
        { type: "uint64", name: "asset_id" }
      ],
      returns: { type: "uint64" }
    },
    {
      name: "verifyCredential",
      args: [{ type: "uint64", name: "credential_id" }],
      returns: { type: "bool" }
    },
    {
      name: "revokeCredential",
      args: [{ type: "uint64", name: "credential_id" }],
      returns: { type: "void" }
    }
  ]
});

function methodByName(name: string): ABIMethod {
  const method = trustChainABI.methods.find((candidate) => candidate.name === name);
  if (!method) throw new Error(`Method ${name} missing in ABI`);
  return method;
}

function toBytes(value: Uint8Array | string): Uint8Array {
  if (value instanceof Uint8Array) return value;
  return base64ToBytes(value);
}

function toNumber(value: number | bigint | undefined): number {
  if (typeof value === "bigint") return Number(value);
  return value ?? 0;
}

function metadataHashBytes(input?: string): Uint8Array | undefined {
  if (!input) return undefined;
  const normalized = input.replace(/[^a-fA-F0-9]/g, "").padEnd(64, "0").slice(0, 64);
  const bytes = new Uint8Array(32);
  for (let i = 0; i < 32; i += 1) {
    bytes[i] = Number.parseInt(normalized.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function boxKey(prefix: string, credentialId: number): Uint8Array {
  const id = algosdk.encodeUint64(credentialId);
  const key = new Uint8Array(prefix.length + id.length);
  key.set(encoder.encode(prefix), 0);
  key.set(id, prefix.length);
  return key;
}

function issuerBoxKey(address: string): Uint8Array {
  const decodedAddress = algosdk.decodeAddress(address).publicKey;
  const prefix = encoder.encode("issuer:");
  const key = new Uint8Array(prefix.length + decodedAddress.length);
  key.set(prefix, 0);
  key.set(decodedAddress, prefix.length);
  return key;
}

function decodeGlobalState(state: unknown[]): GlobalState {
  let credentialCount = 0;
  let issuerAddress = "";
  state.forEach((entry) => {
    const stateEntry = entry as {
      key: Uint8Array | string;
      value: { uint?: number | bigint; bytes?: Uint8Array | string };
    };
    const key = utf8FromBytes(toBytes(stateEntry.key));
    if (key === "credential_count") {
      credentialCount = toNumber(stateEntry.value.uint);
    }
    if (key === "issuer_address" && stateEntry.value.bytes) {
      const pubkey = toBytes(stateEntry.value.bytes);
      issuerAddress = algosdk.encodeAddress(pubkey);
    }
  });
  return { credentialCount, issuerAddress };
}

export async function getGlobalState(): Promise<GlobalState> {
  const app = await algod.getApplicationByID(APP_ID).do();
  const state: unknown[] = (app.params.globalState ??
    (app.params as unknown as { "global-state"?: [] })["global-state"] ??
    []) as unknown[];
  return decodeGlobalState(state);
}

export async function getCredentialById(id: number): Promise<CredentialRecord | null> {
  if (!APP_ID || id < 1) return null;

  const credentialBox = await algod.getApplicationBoxByName(APP_ID, boxKey("cred:", id)).do().catch(() => null);
  if (!credentialBox) return null;

  const payload = toBytes(credentialBox.value);
  if (payload.length < 74) return null;

  const owner = algosdk.encodeAddress(payload.slice(0, 32));
  const assetId = toNumber(algosdk.decodeUint64(payload.slice(32, 40), "safe"));
  const revoked = payload[40] === 1;
  const verified = payload[41] === 1;
  const issuedBy = algosdk.encodeAddress(payload.slice(42, 74));
  const credentialHash = utf8FromBytes(payload.slice(74));

  return {
    id,
    owner,
    issuedBy,
    credentialHash,
    assetId,
    revoked,
    verified
  };
}

export async function listCredentialsForAddress(address: string): Promise<CredentialRecord[]> {
  const state = await getGlobalState();
  const credentials: CredentialRecord[] = [];
  for (let id = 1; id <= state.credentialCount; id += 1) {
    const credential = await getCredentialById(id);
    if (credential?.owner === address) {
      credentials.push(credential);
    }
  }
  return credentials;
}

export async function issueCredential(params: {
  sender: string;
  signer: TransactionSigner;
  recipient: string;
  credentialHash: string;
  assetId: number;
}): Promise<{ txId: string; credentialId: number }> {
  const state = await getGlobalState();
  const nextCredentialId = state.credentialCount + 1;
  const suggestedParams = await algod.getTransactionParams().do();
  const atc = new AtomicTransactionComposer();

  atc.addMethodCall({
    appID: APP_ID,
    sender: params.sender,
    suggestedParams,
    signer: params.signer,
    method: methodByName("issueCredential"),
    methodArgs: [params.recipient, params.credentialHash, params.assetId],
    appAccounts: [params.recipient],
    boxes: [
      { appIndex: APP_ID, name: issuerBoxKey(params.sender) },
      { appIndex: APP_ID, name: boxKey("cred:", nextCredentialId) }
    ]
  });

  const result = await atc.execute(algod, 3);
  const methodResult = result.methodResults[0];
  return {
    txId: methodResult.txID ?? "",
    credentialId: Number(methodResult.returnValue ?? nextCredentialId)
  };
}

export async function verifyCredential(params: {
  sender: string;
  signer: TransactionSigner;
  credentialId: number;
}): Promise<string> {
  const suggestedParams = await algod.getTransactionParams().do();
  const atc = new AtomicTransactionComposer();

  atc.addMethodCall({
    appID: APP_ID,
    sender: params.sender,
    suggestedParams,
    signer: params.signer,
    method: methodByName("verifyCredential"),
    methodArgs: [params.credentialId],
    boxes: [{ appIndex: APP_ID, name: boxKey("cred:", params.credentialId) }]
  });
  const result = await atc.execute(algod, 3);
  return result.methodResults[0].txID ?? "";
}

export async function revokeCredential(params: {
  sender: string;
  signer: TransactionSigner;
  credentialId: number;
}): Promise<string> {
  const suggestedParams = await algod.getTransactionParams().do();
  const atc = new AtomicTransactionComposer();
  atc.addMethodCall({
    appID: APP_ID,
    sender: params.sender,
    suggestedParams,
    signer: params.signer,
    method: methodByName("revokeCredential"),
    methodArgs: [params.credentialId],
    boxes: [
      { appIndex: APP_ID, name: issuerBoxKey(params.sender) },
      { appIndex: APP_ID, name: boxKey("cred:", params.credentialId) }
    ]
  });
  const result = await atc.execute(algod, 3);
  return result.methodResults[0].txID ?? "";
}

export async function createCredentialAsset(params: {
  sender: string;
  signer: TransactionSigner;
  assetName: string;
  assetUrl: string;
  metadataHash?: string;
}): Promise<number> {
  const suggestedParams = await algod.getTransactionParams().do();
  const createTxn = algosdk.makeAssetCreateTxnWithSuggestedParamsFromObject({
    sender: params.sender,
    total: 1,
    decimals: 0,
    defaultFrozen: false,
    unitName: "TRST",
    assetName: params.assetName,
    assetURL: params.assetUrl,
    manager: params.sender,
    reserve: params.sender,
    freeze: params.sender,
    clawback: params.sender,
    suggestedParams,
    assetMetadataHash: metadataHashBytes(params.metadataHash)
  });

  const signed = await params.signer([createTxn], [0]);
  const send = await algod.sendRawTransaction(signed[0]).do();
  await algosdk.waitForConfirmation(algod, send.txid, 4);
  const pending = await algod.pendingTransactionInformation(send.txid).do();
  return Number(pending.assetIndex ?? (pending as { "asset-index"?: number })["asset-index"]);
}
