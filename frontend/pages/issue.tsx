import Head from "next/head";
import { FormEvent, useState } from "react";
import algosdk from "algosdk";
import GlowingCard from "@/components/GlowingCard";
import { createCredentialAsset, issueCredential } from "@/lib/algorand";
import { useWallet } from "@/lib/wallet-context";
import { sha256 } from "@/utils/encoding";

type IssueForm = {
  recipient: string;
  title: string;
  description: string;
  proofUrl: string;
};

const initialForm: IssueForm = {
  recipient: "",
  title: "",
  description: "",
  proofUrl: ""
};

export default function IssuePage() {
  const { activeAddress, signer } = useWallet();
  const [form, setForm] = useState<IssueForm>(initialForm);
  const [status, setStatus] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!activeAddress || !signer) {
      setStatus("Please connect Pera wallet first.");
      return;
    }

    if (!algosdk.isValidAddress(form.recipient)) {
      setStatus("Recipient address is invalid.");
      return;
    }

    setIsSubmitting(true);
    setStatus("Creating credential NFT asset...");
    try {
      const rawCredential = `${form.title}|${form.description}|${form.proofUrl}|${Date.now()}`;
      const credentialHash = await sha256(rawCredential);
      const assetName = `TrustChain-${form.title.substring(0, 20) || "Credential"}`;
      const assetId = await createCredentialAsset({
        sender: activeAddress,
        signer,
        assetName,
        assetUrl: form.proofUrl || "https://trustchain.app/credential",
        metadataHash: credentialHash
      });

      setStatus("Writing credential to TrustChain smart contract...");
      const result = await issueCredential({
        sender: activeAddress,
        signer,
        recipient: form.recipient,
        credentialHash,
        assetId
      });

      setStatus(
        `Credential issued successfully. Credential ID: ${result.credentialId}, ASA ID: ${assetId}, Tx: ${result.txId}`
      );
      setForm(initialForm);
    } catch (err) {
      setStatus(`Issue failed: ${(err as Error).message}`);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <Head>
        <title>Issue Credential | TrustChain</title>
        <meta
          name="description"
          content="Issue blockchain credentials as Algorand assets and anchor verification metadata on TrustChain."
        />
      </Head>

      <div className="mx-auto max-w-3xl space-y-6">
        <h1 className="text-3xl font-bold">Issue Credential</h1>
        <GlowingCard>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm text-secondary">Recipient Wallet Address</label>
              <input
                required
                value={form.recipient}
                onChange={(event) => setForm((prev) => ({ ...prev, recipient: event.target.value.trim() }))}
                className="focus-ring w-full rounded-xl border border-slate-600/70 bg-slate-950/45 px-4 py-3 text-sm outline-none transition"
                placeholder="Algorand recipient wallet"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm text-secondary">Credential Title</label>
              <input
                required
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                className="focus-ring w-full rounded-xl border border-slate-600/70 bg-slate-950/45 px-4 py-3 text-sm outline-none transition"
                placeholder="B.Tech Degree, Cybersecurity Certificate, etc."
              />
            </div>
            <div>
              <label className="mb-2 block text-sm text-secondary">Description</label>
              <textarea
                required
                value={form.description}
                onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                className="focus-ring h-24 w-full rounded-xl border border-slate-600/70 bg-slate-950/45 px-4 py-3 text-sm outline-none transition"
                placeholder="Credential details"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm text-secondary">Proof URL (optional)</label>
              <input
                value={form.proofUrl}
                onChange={(event) => setForm((prev) => ({ ...prev, proofUrl: event.target.value }))}
                className="focus-ring w-full rounded-xl border border-slate-600/70 bg-slate-950/45 px-4 py-3 text-sm outline-none transition"
                placeholder="https://example.com/proof"
              />
            </div>

            <button
              disabled={isSubmitting}
              className="focus-ring soft-float btn-primary rounded-xl px-5 py-2 font-semibold shadow-neon disabled:opacity-60"
            >
              {isSubmitting ? "Processing..." : "Issue On-chain Credential"}
            </button>
          </form>
        </GlowingCard>

        {status && <GlowingCard className="text-sm text-secondary">{status}</GlowingCard>}
      </div>
    </>
  );
}
