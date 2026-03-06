import { PropsWithChildren } from "react";
import clsx from "clsx";
import { motion } from "framer-motion";

type GlowingCardProps = PropsWithChildren<{
  className?: string;
}>;

export default function GlowingCard({ children, className }: GlowingCardProps) {
  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ type: "spring", stiffness: 210, damping: 19 }}
      className={clsx("glass soft-float rounded-2xl p-6 neon-border", className)}
    >
      {children}
    </motion.div>
  );
}
