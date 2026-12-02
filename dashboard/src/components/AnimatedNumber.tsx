import { useEffect } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";

interface AnimatedNumberProps {
  value: number;
  suffix?: string;
}

// Counts toward `value` using a motion value, so the number updates the DOM
// directly each frame instead of re-rendering React.
export default function AnimatedNumber({ value, suffix = "" }: AnimatedNumberProps) {
  const progress = useMotionValue(0);
  const text = useTransform(progress, (v) => `${Math.round(v)}${suffix}`);

  useEffect(() => {
    const controls = animate(progress, value, { duration: 0.8, ease: "easeOut" });
    return () => controls.stop();
  }, [value, progress]);

  return <motion.span>{text}</motion.span>;
}
