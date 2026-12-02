import { motion } from "framer-motion";
import type { CSSProperties } from "react";
import type { Scenario, Severity } from "../types";
import { SEVERITY_COLOR } from "../types";
import Panel from "./Panel";

interface AlertQueueProps {
  scenarios: Scenario[];
  activeId: string | null;
  runningId: string | null;
  onRun: (scenario: Scenario) => void;
}

function timeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const hours = Math.max(1, Math.round(diffMs / 3_600_000));
  return hours < 24 ? `${hours}h ago` : `${Math.round(hours / 24)}d ago`;
}

export default function AlertQueue({ scenarios, activeId, runningId, onRun }: AlertQueueProps) {
  return (
    <Panel title="Splunk alert queue" meta={`${scenarios.length} alerts`} delay={0.14}>
      <div className="alert-list">
        {scenarios.map((scenario) => {
          const severity: Severity = scenario.result.score.severity;
          const isActive = activeId === scenario.id;
          const isRunning = runningId === scenario.id;
          return (
            <button
              key={scenario.id}
              className={`alert-item${isActive ? " active" : ""}${isRunning ? " running" : ""}`}
              style={{ "--sev": SEVERITY_COLOR[severity] } as CSSProperties}
              onClick={() => onRun(scenario)}
              disabled={runningId !== null}
              aria-pressed={isActive}
            >
              {isActive && (
                <motion.span
                  layoutId="alert-highlight"
                  className="alert-highlight"
                  transition={{ type: "spring", stiffness: 420, damping: 36 }}
                />
              )}
              <span className="alert-content">
                <span className="alert-top">
                  <span className="alert-rule">{scenario.label}</span>
                  <span className="sev">{isRunning ? "Processing" : severity}</span>
                </span>
                <span className="alert-meta">
                  {scenario.result.alert.host} · {scenario.result.alert.user} ·{" "}
                  {timeAgo(scenario.result.alert._time)}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}
