import { motion } from "framer-motion";
import AnimatedNumber from "./AnimatedNumber";
import { EASE_OUT } from "../motion";

interface StatsStripProps {
  processed: number;
  ticketsCreated: number;
  avgScore: number;
  highestSeverity: string;
}

export default function StatsStrip({ processed, ticketsCreated, avgScore, highestSeverity }: StatsStripProps) {
  const tiles = [
    { label: "Alerts processed", value: <AnimatedNumber value={processed} /> },
    { label: "Tickets created", value: <AnimatedNumber value={ticketsCreated} /> },
    { label: "Average risk score", value: processed ? <AnimatedNumber value={avgScore} suffix="/100" /> : "-" },
    { label: "Highest severity", value: processed ? highestSeverity : "-" },
  ];
  return (
    <motion.div
      className="stats"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.44, ease: EASE_OUT }}
    >
      {tiles.map((tile) => (
        <div className="stat" key={tile.label}>
          <div className="stat-value">{tile.value}</div>
          <div className="stat-label">{tile.label}</div>
        </div>
      ))}
    </motion.div>
  );
}
