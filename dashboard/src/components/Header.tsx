import { motion } from "framer-motion";
import { LogoMark } from "./icons";
import { EASE_OUT } from "../motion";

interface HeaderProps {
  repoUrl: string;
}

const LINKS = [
  { href: "#console", label: "Console" },
  { href: "#scoring", label: "Scoring" },
  { href: "#run", label: "Run it" },
];

export default function Header({ repoUrl }: HeaderProps) {
  return (
    <motion.header
      className="header"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE_OUT }}
    >
      <a className="brand" href="#top" aria-label="SOC Triage Console, back to top">
        <span className="brand-mark">
          <LogoMark width={20} height={20} />
        </span>
        <span className="brand-name">soc-triage</span>
      </a>
      <nav className="nav" aria-label="Sections">
        {LINKS.map((link) => (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ))}
        <a className="btn btn-primary btn-sm" href={repoUrl} target="_blank" rel="noreferrer">
          View on GitHub
        </a>
      </nav>
    </motion.header>
  );
}
