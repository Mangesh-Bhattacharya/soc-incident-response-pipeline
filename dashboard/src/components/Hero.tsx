import { motion } from "framer-motion";
import { ArrowIcon, PlayIcon, ReplayIcon } from "./icons";
import { EASE_OUT } from "../motion";

interface HeroProps {
  onWatch: () => void;
  hasRun: boolean;
  isRunning: boolean;
  autoPlaying: boolean;
}

const REPO_URL = "https://github.com/Mangesh-Bhattacharya/soc-incident-response-pipeline";

export default function Hero({ onWatch, hasRun, isRunning, autoPlaying }: HeroProps) {
  return (
    <motion.section
      className="hero"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.08, ease: EASE_OUT }}
    >
      <div className="hero-copy">
        <h2>Alert triage, automated end to end</h2>
        <p>
          Splunk detects it, the pipeline enriches it against VirusTotal and AbuseIPDB, scores it,
          and opens a Jira ticket only when it is worth an analyst's time. This console animates
          that exact pipeline so you can watch it work before wiring it into your own stack.
        </p>
        <div className="hero-actions">
          <button className="btn btn-primary" onClick={onWatch} disabled={isRunning}>
            {hasRun ? <ReplayIcon width={16} height={16} /> : <PlayIcon width={16} height={16} />}
            {isRunning ? "Running" : hasRun ? "Replay the demo" : "Watch it work"}
          </button>
          <a className="btn btn-ghost" href={REPO_URL} target="_blank" rel="noreferrer">
            View the source
            <ArrowIcon width={16} height={16} />
          </a>
        </div>
        <p className="hero-hint" style={{ visibility: autoPlaying ? "visible" : "hidden" }}>
          Auto-playing a critical alert. Select any alert in the queue to try your own.
        </p>
      </div>
      <div className="hero-stats">
        <div className="hero-stat">
          <strong>5</strong>
          <span>live scenarios</span>
        </div>
        <div className="hero-stat">
          <strong>34</strong>
          <span>tests passing</span>
        </div>
        <div className="hero-stat">
          <strong>MIT</strong>
          <span>open source</span>
        </div>
      </div>
    </motion.section>
  );
}
