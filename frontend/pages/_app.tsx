import type { AppProps } from "next/app";
import { useRouter } from "next/router";
import { AnimatePresence, motion } from "framer-motion";
import { Sora } from "next/font/google";
import "@/styles/globals.css";
import Layout from "@/components/Layout";
import { WalletProvider } from "@/lib/wallet-context";
import { ThemeProvider } from "@/lib/theme-context";

const sora = Sora({ subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();

  return (
    <ThemeProvider>
      <WalletProvider>
        <div className={`app-shell ${sora.className}`}>
          <Layout>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={router.asPath}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.28, ease: "easeOut" }}
              >
                <Component {...pageProps} />
              </motion.div>
            </AnimatePresence>
          </Layout>
        </div>
      </WalletProvider>
    </ThemeProvider>
  );
}
