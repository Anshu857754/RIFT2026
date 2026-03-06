import { motion } from "framer-motion";

const cards = [
  { id: "01", title: "Degree Credential", subtitle: "University Verified", x: "-8%", y: "8%", delay: 0.1 },
  { id: "14", title: "Hackathon Badge", subtitle: "Web3 Verified", x: "62%", y: "16%", delay: 0.25 },
  { id: "28", title: "Employment Proof", subtitle: "Org Signed", x: "8%", y: "68%", delay: 0.2 }
];

export default function FloatingCredentialCards() {
  return (
    <div className="pointer-events-none absolute inset-0 hidden md:block">
      {cards.map((card, index) => (
        <motion.article
          key={card.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: card.delay, duration: 0.55 }}
          style={{ left: card.x, top: card.y }}
          className="absolute w-48 rounded-2xl border border-cyan-200/25 bg-slate-900/40 p-4 text-left shadow-[0_0_22px_rgba(70,214,255,0.22)] backdrop-blur-xl"
          whileHover={{ y: -6 }}
        >
          <p className="text-xs tracking-[0.16em] text-cyan-200/90">Credential #{card.id}</p>
          <h3 className="mt-2 text-sm font-semibold text-slate-100">{card.title}</h3>
          <p className="mt-1 text-xs text-slate-300">{card.subtitle}</p>
          <motion.div
            className="mt-3 h-1 w-full rounded-full bg-gradient-to-r from-cyan-300/70 to-violet-400/70"
            animate={{ opacity: [0.55, 1, 0.55] }}
            transition={{ repeat: Infinity, duration: 2.4, delay: index * 0.2 }}
          />
        </motion.article>
      ))}
    </div>
  );
}
