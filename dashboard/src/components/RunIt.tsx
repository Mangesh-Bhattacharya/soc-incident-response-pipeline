import { useState } from "react";
import { motion } from "framer-motion";
import { EASE_OUT } from "../motion";

interface RunItProps {
  repoUrl: string;
}

export default function RunIt({ repoUrl }: RunItProps) {
  const [copied, setCopied] = useState(false);
  const commands = `git clone ${repoUrl}\ncd soc-incident-response-pipeline\ndocker compose up --build`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(commands);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard can be unavailable (insecure context, permissions); the text is still selectable.
    }
  };

  return (
    <motion.section
      id="run"
      className="section"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, ease: EASE_OUT }}
    >
      <div className="section-copy">
        <h2>Run it on your own machine</h2>
        <p>
          Docker is the only requirement. The dashboard and the Python API run in containers behind an nginx proxy that is bound to
          127.0.0.1, so nothing is exposed to your network. Then open localhost:8080.
        </p>
        <p>This page is the demo build: canned alerts, the same scoring rules, no backend. The compose stack runs the real pipeline.</p>
      </div>
      <div className="terminal">
        <div className="terminal-bar">
          <span>terminal</span>
          <button type="button" className="copy-btn" onClick={copy}>
            {copied ? "copied" : "copy"}
          </button>
        </div>
        <pre>
          <code>{commands}</code>
        </pre>
      </div>
    </motion.section>
  );
}
