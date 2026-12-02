import { motion } from "framer-motion";
import type { ComponentType, SVGProps } from "react";
import type { Stage } from "../types";
import { STAGE_ORDER } from "../types";
import { GaugeIcon, GlobeIcon, PulseIcon, ShieldIcon, TicketIcon } from "./icons";
import Panel from "./Panel";

interface StepDef {
  stage: Stage;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  sub: string;
}

const STEPS: StepDef[] = [
  { stage: "normalizing", Icon: PulseIcon, label: "Splunk alert", sub: "Normalize" },
  { stage: "virustotal", Icon: ShieldIcon, label: "VirusTotal", sub: "File reputation" },
  { stage: "abuseipdb", Icon: GlobeIcon, label: "AbuseIPDB", sub: "IP reputation" },
  { stage: "scoring", Icon: GaugeIcon, label: "Score", sub: "Risk rubric" },
  { stage: "ticketing", Icon: TicketIcon, label: "Jira ticket", sub: "Create or log" },
];

type StepState = "pending" | "active" | "done";

function stepState(stepStage: Stage, current: Stage): StepState {
  if (current === "idle") return "pending";
  const currentIndex = STAGE_ORDER.indexOf(current);
  const stepIndex = STAGE_ORDER.indexOf(stepStage);
  if (stepIndex < currentIndex || current === "done") return "done";
  if (stepIndex === currentIndex) return "active";
  return "pending";
}

export default function PipelineFlow({ stage }: { stage: Stage }) {
  const meta = stage === "idle" ? "Idle" : stage === "done" ? "Complete" : "Running";
  return (
    <Panel title="Pipeline" meta={meta} delay={0.2}>
      <ol className="pipeline">
        {STEPS.map(({ stage: stepStage, Icon, label, sub }, i) => {
          const state = stepState(stepStage, stage);
          return (
            <li key={stepStage} className="pipeline-item" style={{ flex: i === STEPS.length - 1 ? "0 0 auto" : "1 1 auto" }}>
              <div className={`step step-${state}`}>
                <motion.div
                  className="step-node"
                  animate={{ scale: state === "active" ? 1.06 : 1 }}
                  transition={{ type: "spring", stiffness: 320, damping: 22 }}
                >
                  {state === "done" ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <motion.path
                        d="M5 12.5l4.5 4.5L19 7.5"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.35, ease: "easeOut" }}
                      />
                    </svg>
                  ) : (
                    <Icon width={18} height={18} />
                  )}
                </motion.div>
                <span className="step-label">{label}</span>
                <span className="step-sub">{sub}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className="connector" aria-hidden="true">
                  <motion.span
                    className="connector-fill"
                    initial={false}
                    animate={{ scaleX: state === "done" ? 1 : 0 }}
                    transition={{ duration: 0.45, ease: "easeInOut" }}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}
