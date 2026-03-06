import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";
import { TransactionSigner } from "algosdk";
import { PeraWalletConnect } from "@perawallet/connect";
import { base64ToBytes } from "@/utils/encoding";

type WalletContextValue = {
  activeAddress: string | null;
  isConnecting: boolean;
  connectWallet: () => Promise<void>;
  disconnectWallet: () => Promise<void>;
  signer: TransactionSigner | null;
};

const WalletContext = createContext<WalletContextValue | undefined>(undefined);
const peraWallet = new PeraWalletConnect();

export function WalletProvider({ children }: PropsWithChildren) {
  const [activeAddress, setActiveAddress] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  const connectWallet = useCallback(async () => {
    setIsConnecting(true);
    try {
      const accounts = await peraWallet.connect();
      setActiveAddress(accounts[0] ?? null);
      peraWallet.connector?.on("disconnect", () => setActiveAddress(null));
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const disconnectWallet = useCallback(async () => {
    await peraWallet.disconnect();
    setActiveAddress(null);
  }, []);

  useEffect(() => {
    peraWallet.reconnectSession().then((accounts) => {
      if (accounts.length > 0) {
        setActiveAddress(accounts[0]);
      }
    });
  }, []);

  const signer = useMemo<TransactionSigner | null>(() => {
    if (!activeAddress) return null;
    return async (txnGroup, indexesToSign) => {
      const txnsToSign = indexesToSign.map((index) => ({
        txn: txnGroup[index]
      }));
      const signedResponse = (await peraWallet.signTransaction([txnsToSign])) as
        | Uint8Array[]
        | string[]
        | Array<Uint8Array | string>;
      const signedGroup = signedResponse as Array<Uint8Array | string>;
      return signedGroup.map((signedTxn) =>
        signedTxn instanceof Uint8Array ? signedTxn : base64ToBytes(signedTxn)
      );
    };
  }, [activeAddress]);

  return (
    <WalletContext.Provider
      value={{
        activeAddress,
        isConnecting,
        connectWallet,
        disconnectWallet,
        signer
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error("useWallet must be used inside WalletProvider");
  }
  return context;
}
