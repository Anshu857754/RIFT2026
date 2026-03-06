import Head from "next/head";
import { FormEvent, useState } from "react";
import GlowingCard from "@/components/GlowingCard";
import { getCredentialById, verifyCredential } from "@/lib/algorand";
import { useWallet } from "@/lib/wallet-context";

export default function VerifyPage() {
  const { activeAddress, signer } = useWallet();
  const [credentialId, setCredentialId] = useState("");
  const [status, setStatus] = useState("");
  const [isWorking, setIsWorking] = useState(false);

  async function handleCheck(event: FormEvent) {
    event.preventDefault();
    const id = Number(credentialId);
    if (!id || id < 1) {
      setStatus("Enter a valid credential ID.");
      return;
    }

    setIsWorking(true);
    setStatus("Fetching on-chain credential...");
    try {
      const record = await getCredentialById(id);
      if (!record) {
        setStatus("Credential not found on-chain.");
        return;
      }

      if (record.revoked) {
        setStatus(`Credential ${id} is revoked and cannot be verified.`);
        return;
      }

      if (activeAddress && signer) {
        const txId = await verifyCredential({
          sender: activeAddress,
          signer,
          credentialId: id
        });
        setStatus(
          `Credential ${id} verified on-chain. Owner: ${record.owner}, ASA: ${record.assetId}, Tx: ${txId}`
        );
      } else {
        setStatus(
          `Credential found. Owner: ${record.owner}, ASA: ${record.assetId}, Revoked: ${record.revoked}, Verified: ${record.verified}. Connect wallet to submit verify transaction.`
        );
      }
    } catch (err) {
      setStatus(`Verification failed: ${(err as Error).message}`);
    } finally {
      setIsWorking(false);
    }
  }

  return (
    <>
      <Head>
        <title>Verify Credential | TrustChain</title>
        <meta
          name="description"
          content="Verify blockchain credentials by Credential ID using Algorand on-chain state."
        />
      </Head>

      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="text-3xl font-bold">Credential Verification</h1>
        <GlowingCard>
          <form className="space-y-4" onSubmit={handleCheck}>
            <label className="block text-sm text-secondary">Credential ID</label>
            <input
              required
              type="number"
              min={1}
              value={credentialId}
              onChange={(event) => setCredentialId(event.target.value)}
              className="focus-ring w-full rounded-xl border border-slate-600/70 bg-slate-950/45 px-4 py-3 outline-none transition"
              placeholder="Enter credential id"
            />

            <button
              disabled={isWorking}
              className="focus-ring soft-float btn-primary rounded-xl px-5 py-2 font-semibold shadow-neon disabled:opacity-60"
            >
              {isWorking ? "Checking..." : "Verify On-chain"}
            </button>
          </form>
        </GlowingCard>

        {status && <GlowingCard className="text-sm text-secondary">{status}</GlowingCard>}
      </div>
    </>
  );
}
