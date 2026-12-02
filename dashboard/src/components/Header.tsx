import { motion } from "framer-motion";
import { LogoMark } from "./icons";
import { EASE_OUT } from "../motion";

interface HeaderProps {
  live: boolean;
}

export default function Header({ live }: HeaderProps) {
  return (
    <motion.header
      className="header"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE_OUT }}
    >
      <div className="brand">
        <span className="brand-mark">
          <LogoMark width={22} height={22} />
        </span>
        <div>
          <h1>SOC Triage Console</h1>
          <p className="brand-sub">Detect, enrich, score, ticket</p>
        </div>
      </div>
      <div className={`status${live ? " status-live" : ""}`} role="status">
        <span className="status-dot" />
        {live ? "Live backend connected" : "Demo mode: canned scenarios, real scoring rules"}
      </div>
    </motion.header>
  );
}
