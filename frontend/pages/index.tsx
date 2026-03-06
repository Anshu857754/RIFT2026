import Head from "next/head";
import Link from "next/link";
import { motion } from "framer-motion";
import BlockchainHeroCanvas from "@/components/BlockchainHeroCanvas";
import GlowingCard from "@/components/GlowingCard";
import WalletButton from "@/components/WalletButton";
import FloatingCredentialCards from "@/components/FloatingCredentialCards";

const features = [
  {
    title: "On-chain Credential Minting",
    description: "Issue tamper-proof credentials as Algorand Standard Assets for instant trust."
  },
  {
    title: "Real-time Verification",
    description: "Verify authenticity directly from Testnet state and smart-contract record integrity."
  },
  {
    title: "Issuer-controlled Revocation",
    description: "Revoke compromised credentials without deleting history, preserving auditability."
  }
];

export default function HomePage() {
  return (
    <>
      <Head>
        <title>TrustChain | Decentralized Credential Verification on Algorand</title>
        <meta
          name="description"
          content="TrustChain is a decentralized identity and credential verification platform built on Algorand."
        />
        <meta property="og:title" content="TrustChain | Web3 Credential Verification" />
        <meta
          property="og:description"
          content="Issue, verify, and revoke verifiable credentials on Algorand with wallet-native trust."
        />
        <meta property="og:type" content="website" />
      </Head>

      <section className="grid items-center gap-10 lg:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="space-y-6"
        >
          <p className="inline-block rounded-full border border-cyan-300/30 bg-cyan-300/10 px-4 py-1 text-xs uppercase tracking-[0.2em] text-cyan-100">
            Algorand Credential Network
          </p>
          <h1 className="text-4xl font-bold leading-tight md:text-6xl lg:text-7xl">
            Verified identity, minted for the future with <span className="text-cyan-300">TrustChain</span>
          </h1>
          <p className="max-w-xl text-base text-secondary md:text-lg">
            A production-ready Web3 identity platform where organizations issue certificate NFTs, and anyone
            verifies authenticity on Algorand Testnet in seconds.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <WalletButton />
            <Link
              href="/dashboard"
              className="focus-ring soft-float rounded-xl border border-slate-500 bg-slate-900/55 px-5 py-2 font-medium text-slate-100 transition hover:border-cyan-300/50 hover:text-cyan-200"
            >
              Open Dashboard
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.1 }}
          className="relative"
        >
          <BlockchainHeroCanvas />
          <FloatingCredentialCards />
        </motion.div>
      </section>

      <section className="mt-16 grid gap-5 md:grid-cols-3">
        {features.map((feature, idx) => (
          <motion.div
            key={feature.title}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.08 }}
            viewport={{ once: true }}
          >
            <GlowingCard className="h-full">
              <h2 className="text-xl font-semibold text-cyan-200">{feature.title}</h2>
              <p className="mt-3 text-sm text-secondary">{feature.description}</p>
            </GlowingCard>
          </motion.div>
        ))}
      </section>
    </>
  );
}
