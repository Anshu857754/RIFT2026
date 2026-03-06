import Head from "next/head";
import { useEffect, useMemo, useState } from "react";
import GlowingCard from "@/components/GlowingCard";
import { CredentialRecord, listCredentialsForAddress } from "@/lib/algorand";
import { useWallet } from "@/lib/wallet-context";

export default function DashboardPage() {
  const { activeAddress } = useWallet();
  const [credentials, setCredentials] = useState<CredentialRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadCredentials() {
    if (!activeAddress) return;
    setError(null);
    setIsLoading(true);
    try {
      const data = await listCredentialsForAddress(activeAddress);
      setCredentials(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadCredentials();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAddress]);

  const verifiedCount = useMemo(() => credentials.filter((credential) => credential.verified).length, [credentials]);

  return (
    <>
      <Head>
        <title>TrustChain Dashboard | Wallet Credentials</title>
        <meta
          name="description"
          content="View issued and verified credentials stored on Algorand through the TrustChain dashboard."
        />
      </Head>

      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Credential Dashboard</h1>

        {!activeAddress && (
          <GlowingCard>
            <p className="text-secondary">Connect your Pera wallet to view credentials and wallet details.</p>
          </GlowingCard>
        )}

        {activeAddress && (
          <div className="grid gap-5 md:grid-cols-3">
            <GlowingCard>
              <p className="text-sm text-secondary">Connected Wallet</p>
              <p className="mt-2 break-all text-cyan-200">{activeAddress}</p>
            </GlowingCard>
            <GlowingCard>
              <p className="text-sm text-secondary">Issued Credentials</p>
              <p className="mt-3 text-3xl font-semibold text-cyan-200">{credentials.length}</p>
            </GlowingCard>
            <GlowingCard>
              <p className="text-sm text-secondary">Verified Credentials</p>
              <p className="mt-3 text-3xl font-semibold text-violet-200">{verifiedCount}</p>
            </GlowingCard>
          </div>
        )}

        {activeAddress && (
          <GlowingCard>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-semibold">Your Credentials</h2>
              <button
                onClick={loadCredentials}
                className="focus-ring soft-float rounded-lg border border-cyan-300/40 px-3 py-1 text-sm text-cyan-200 transition hover:bg-cyan-500/15"
              >
                Refresh
              </button>
            </div>

            {isLoading && <p className="text-secondary">Loading credentials from on-chain boxes...</p>}
            {error && <p className="text-red-300">{error}</p>}

            {!isLoading && credentials.length === 0 && (
              <p className="text-secondary">No credentials found for this wallet yet.</p>
            )}

            <div className="space-y-3">
              {credentials.map((credential) => (
                <div key={credential.id} className="glass rounded-xl border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-cyan-200">Credential #{credential.id}</p>
                    <div className="flex gap-2">
                      <span
                        className={`rounded-full px-2 py-1 text-xs ${credential.revoked ? "bg-red-500/20 text-red-200" : "bg-emerald-500/20 text-emerald-200"}`}
                      >
                        {credential.revoked ? "Revoked" : "Active"}
                      </span>
                      <span
                        className={`rounded-full px-2 py-1 text-xs ${credential.verified ? "bg-cyan-500/20 text-cyan-200" : "bg-slate-600/50 text-slate-200"}`}
                      >
                        {credential.verified ? "Verified" : "Unverified"}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-secondary">ASA ID: {credential.assetId}</p>
                  <p className="mt-2 break-all text-xs text-secondary">Hash: {credential.credentialHash}</p>
                </div>
              ))}
            </div>
          </GlowingCard>
        )}
      </div>
    </>
  );
}
