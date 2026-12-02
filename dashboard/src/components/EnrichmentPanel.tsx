import { AnimatePresence, motion } from "framer-motion";
import type { CSSProperties, ReactNode } from "react";
import type { AbuseIPDBResult, VirusTotalResult } from "../types";
import { SEVERITY_COLOR } from "../types";
import { GlobeIcon, ShieldIcon } from "./icons";
import { EASE_OUT } from "../motion";

interface EnrichmentPanelProps {
  virustotal?: VirusTotalResult;
  abuseipdb?: AbuseIPDBResult;
  showVt: boolean;
  showAbuse: boolean;
}

const cardMotion = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0 },
  transition: { duration: 0.35, ease: EASE_OUT },
};

function Meter({ percent, color }: { percent: number; color: string }) {
  return (
    <div className="meter" style={{ "--meter-color": color } as CSSProperties}>
      <motion.span
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        transition={{ duration: 0.9, delay: 0.15, ease: EASE_OUT }}
      />
    </div>
  );
}

function Row({ label, children, color }: { label: string; children: ReactNode; color?: string }) {
  return (
    <div className="row">
      <dt>{label}</dt>
      <dd style={color ? { color } : undefined}>{children}</dd>
    </div>
  );
}

function EmptyCard({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <motion.div className="empty" {...cardMotion}>
      <span className="empty-icon">{icon}</span>
      {text}
    </motion.div>
  );
}

export default function EnrichmentPanel({ virustotal, abuseipdb, showVt, showAbuse }: EnrichmentPanelProps) {
  const vtTotal = virustotal
    ? virustotal.malicious + virustotal.suspicious + virustotal.harmless + virustotal.undetected
    : 0;

  return (
    <div className="enrichment">
      <AnimatePresence mode="popLayout">
        {showVt && virustotal && virustotal.found ? (
          <motion.article key="vt" className="card" {...cardMotion}>
            <h4>
              <ShieldIcon width={16} height={16} /> VirusTotal
            </h4>
            <p className="card-figure">
              <strong style={{ color: virustotal.malicious ? SEVERITY_COLOR.CRITICAL : undefined }}>
                {virustotal.malicious}
              </strong>
              <span>of {vtTotal} engines flag this hash as malicious</span>
            </p>
            <Meter percent={vtTotal ? (virustotal.malicious / vtTotal) * 100 : 0} color={SEVERITY_COLOR.CRITICAL} />
            <dl className="rows">
              <Row label="Suspicious">{virustotal.suspicious}</Row>
              <Row label="Clean / undetected">
                {virustotal.harmless} / {virustotal.undetected}
              </Row>
              <Row label="File type">{virustotal.type_description ?? "Unknown"}</Row>
            </dl>
          </motion.article>
        ) : showVt && virustotal ? (
          <EmptyCard key="vt-none" icon={<ShieldIcon width={18} height={18} />} text="Hash not seen by VirusTotal before" />
        ) : showVt ? (
          <EmptyCard key="vt-skip" icon={<ShieldIcon width={18} height={18} />} text="No file hash on this alert. VirusTotal skipped" />
        ) : null}
      </AnimatePresence>

      <AnimatePresence mode="popLayout">
        {showAbuse && abuseipdb ? (
          <motion.article key="abuse" className="card" {...cardMotion}>
            <h4>
              <GlobeIcon width={16} height={16} /> AbuseIPDB
            </h4>
            <p className="card-figure">
              <strong
                style={{
                  color:
                    abuseipdb.abuse_confidence_score >= 75
                      ? SEVERITY_COLOR.CRITICAL
                      : abuseipdb.abuse_confidence_score >= 25
                        ? SEVERITY_COLOR.HIGH
                        : undefined,
                }}
              >
                {abuseipdb.abuse_confidence_score}%
              </strong>
              <span>abuse confidence across {abuseipdb.total_reports} reports</span>
            </p>
            <Meter percent={abuseipdb.abuse_confidence_score} color={SEVERITY_COLOR.HIGH} />
            <dl className="rows">
              <Row label="Location / ISP">
                {abuseipdb.country_code ?? "-"} · {abuseipdb.isp ?? "Unknown"}
              </Row>
              <Row label="Tor exit node" color={abuseipdb.is_tor ? SEVERITY_COLOR.HIGH : undefined}>
                {abuseipdb.is_tor ? "Yes" : "No"}
              </Row>
            </dl>
          </motion.article>
        ) : showAbuse ? (
          <EmptyCard key="abuse-skip" icon={<GlobeIcon width={18} height={18} />} text="No source IP on this alert. AbuseIPDB skipped" />
        ) : null}
      </AnimatePresence>

      {!showVt && !showAbuse && (
        <p className="placeholder">Enrichment results appear here as each source responds.</p>
      )}
    </div>
  );
}
