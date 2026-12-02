import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { EASE_OUT } from "../motion";

interface PanelProps {
  title: string;
  meta?: ReactNode;
  /** Seconds to wait before the entrance animation, for a staggered reveal. */
  delay?: number;
  className?: string;
  children: ReactNode;
}

export default function Panel({ title, meta, delay = 0, className, children }: PanelProps) {
  return (
    <motion.section
      className={className ? `panel ${className}` : "panel"}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay, ease: EASE_OUT }}
    >
      <header className="panel-head">
        <h3 className="panel-title">{title}</h3>
        {meta !== undefined && <span className="panel-meta">{meta}</span>}
      </header>
      {children}
    </motion.section>
  );
}
