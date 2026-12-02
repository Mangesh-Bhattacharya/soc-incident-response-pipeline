import { useEffect } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import type { Severity } from "../types";
import { SEVERITY_COLOR } from "../types";

interface ScoreGaugeProps {
  targetScore: number;
  severity: Severity;
  active: boolean;
}

const SIZE = 148;
const CENTER = SIZE / 2;
const RADIUS = 60;
const STROKE = 7;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const TICKET_THRESHOLD = 40; // mirrors the pipeline's ticket-creation threshold
const TRACK = "#ddd7c9";

// Small tick on the ring marking where a score starts creating tickets.
const thresholdAngle = (TICKET_THRESHOLD / 100) * 2 * Math.PI - Math.PI / 2;
const tick = {
  x1: CENTER + (RADIUS - STROKE) * Math.cos(thresholdAngle),
  y1: CENTER + (RADIUS - STROKE) * Math.sin(thresholdAngle),
  x2: CENTER + (RADIUS + STROKE) * Math.cos(thresholdAngle),
  y2: CENTER + (RADIUS + STROKE) * Math.sin(thresholdAngle),
};

export default function ScoreGauge({ targetScore, severity, active }: ScoreGaugeProps) {
  // The ring and the number both read from one motion value, so the whole
  // animation runs outside React's render cycle (no per-frame setState).
  const progress = useMotionValue(0);
  const offset = useTransform(progress, (v) => CIRCUMFERENCE - (v / 100) * CIRCUMFERENCE);
  const label = useTransform(progress, (v) => Math.round(v));

  useEffect(() => {
    const controls = animate(progress, active ? targetScore : 0, {
      duration: active ? 1.1 : 0.35,
      ease: [0.22, 1, 0.36, 1],
    });
    return () => controls.stop();
  }, [active, targetScore, progress]);

  const color = active ? SEVERITY_COLOR[severity] : TRACK;

  return (
    <div className="gauge" role="img" aria-label={active ? `Risk score ${targetScore} of 100, ${severity}` : "No score yet"}>
      <div className="gauge-ring" style={{ width: SIZE, height: SIZE }}>
        <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="none" stroke={TRACK} strokeWidth={STROKE} />
          <motion.circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill="none"
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            style={{ strokeDashoffset: offset }}
            initial={false}
            animate={{ stroke: color }}
            transition={{ duration: 0.4 }}
            transform={`rotate(-90 ${CENTER} ${CENTER})`}
          />
          <line {...tick} stroke="#7d756a" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <div className="gauge-readout">
          <motion.span className="gauge-score">{label}</motion.span>
          <span className="gauge-max">/ 100</span>
        </div>
      </div>
      <motion.div
        className="gauge-severity"
        initial={false}
        animate={{ color: active ? SEVERITY_COLOR[severity] : "#7d756a", opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        {active ? severity : "No score"}
      </motion.div>
    </div>
  );
}
