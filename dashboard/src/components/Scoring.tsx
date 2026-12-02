import { motion } from "framer-motion";
import { EASE_OUT } from "../motion";
import { SEVERITY_COLOR } from "../types";
import type { CSSProperties } from "react";

// Mirrors src/socpipeline/scoring.py. If the rubric changes there, change it here.
const BANDS = [
  { severity: "CRITICAL", range: "80 - 100", priority: "Highest", ticket: true },
  { severity: "HIGH", range: "60 - 79", priority: "High", ticket: true },
  { severity: "MEDIUM", range: "40 - 59", priority: "Medium", ticket: true },
  { severity: "LOW", range: "1 - 39", priority: "Low", ticket: false },
  { severity: "INFO", range: "0", priority: "Lowest", ticket: false },
] as const;

const RULES = [
  ["VirusTotal malicious", "6 points per engine, capped at 60"],
  ["VirusTotal suspicious", "2 points per engine, capped at 10"],
  ["AbuseIPDB confidence", "half of the 0-100 score"],
  ["Known Tor exit node", "10 points"],
] as const;

export default function Scoring() {
  return (
    <motion.section
      id="scoring"
      className="section"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, ease: EASE_OUT }}
    >
      <div className="section-copy">
        <h2>A rubric you can read in one sitting</h2>
        <p>
          No black-box model. Each signal adds points, the total is capped at 100, and the total decides the severity and the Jira
          priority. Below 40 the alert is logged and no ticket is opened.
        </p>
        <p>
          If an enrichment lookup errors out, the pipeline fails closed: the alert still becomes a ticket, at Medium priority, so a
          rate limit never hides a real threat.
        </p>
        <dl className="rules">
          {RULES.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="bands" role="table" aria-label="Severity bands">
        <div className="band band-head" role="row">
          <span role="columnheader">Severity</span>
          <span role="columnheader">Score</span>
          <span role="columnheader">Jira priority</span>
          <span role="columnheader">Ticket</span>
        </div>
        {BANDS.map((band) => (
          <div key={band.severity} className="band" role="row" style={{ "--sev": SEVERITY_COLOR[band.severity] } as CSSProperties}>
            <span className="band-sev" role="cell">
              {band.severity.toLowerCase()}
            </span>
            <span role="cell">{band.range}</span>
            <span role="cell">{band.priority}</span>
            <span role="cell">{band.ticket ? "created" : "logged only"}</span>
          </div>
        ))}
      </div>
    </motion.section>
  );
}
