import { useWallet } from "@/lib/wallet-context";

function compactAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-6)}`;
}

export default function WalletButton() {
  const { activeAddress, connectWallet, disconnectWallet, isConnecting } = useWallet();

  if (activeAddress) {
    return (
      <button
        onClick={disconnectWallet}
        className="focus-ring soft-float rounded-xl border border-cyan-300/40 bg-cyan-500/15 px-4 py-2 text-sm font-medium text-cyan-100 transition hover:bg-cyan-500/25"
      >
        {compactAddress(activeAddress)}
      </button>
    );
  }

  return (
    <button
      onClick={connectWallet}
      disabled={isConnecting}
      className="focus-ring soft-float btn-primary rounded-xl px-5 py-2 text-sm font-semibold shadow-neon transition hover:brightness-105 disabled:opacity-60"
    >
      {isConnecting ? "Connecting..." : "Connect Pera Wallet"}
    </button>
  );
}
