import { AnimatePresence, motion } from "framer-motion";
import type { ScoreResult, TicketResult } from "../types";
import { SEVERITY_COLOR } from "../types";
import { FileIcon, TicketIcon } from "./icons";
import { EASE_OUT } from "../motion";
import Panel from "./Panel";

interface TicketPanelProps {
  ticket?: TicketResult;
  score?: ScoreResult;
  visible: boolean;
}

export default function TicketPanel({ ticket, score, visible }: TicketPanelProps) {
  return (
    <Panel title="Outcome" delay={0.38}>
      <AnimatePresence mode="wait">
        {visible && ticket && score ? (
          <motion.div
            key={ticket.created ? "created" : "skipped"}
            className="outcome"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE_OUT }}
          >
            <span className={`outcome-icon${ticket.created ? " outcome-created" : ""}`}>
              {ticket.created ? <TicketIcon width={18} height={18} /> : <FileIcon width={18} height={18} />}
            </span>
            <div>
              <p className="outcome-title">
                {ticket.created ? `Jira ticket ${ticket.issue_key} created` : "No ticket created, logged only"}
              </p>
              <p className="outcome-body">
                {ticket.created ? (
                  <>
                    Priority{" "}
                    <strong style={{ color: SEVERITY_COLOR[score.severity] }}>{score.jira_priority}</strong>
                    {" · "}
                    <a href={ticket.issue_url ?? "#"} target="_blank" rel="noreferrer">
                      View issue
                    </a>
                  </>
                ) : (
                  `Score ${score.score}/100 stayed below the ticket-creation threshold (40). It is still recorded in the audit log for review.`
                )}
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.p key="waiting" className="placeholder" exit={{ opacity: 0 }}>
            Run an alert through the pipeline to see the outcome.
          </motion.p>
        )}
      </AnimatePresence>
    </Panel>
  );
}
