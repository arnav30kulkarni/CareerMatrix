import { animate, motion, useInView, useMotionValue, useSpring, useTransform, type Variants } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';

export const ease = [0.22, 1, 0.36, 1] as const;

/** Fades and lifts its children into view once, when scrolled to. */
export function Reveal({ children, delay = 0, y = 16, className, style }: { children: ReactNode; delay?: number; y?: number; className?: string; style?: CSSProperties }) {
  return (
    <motion.div
      className={className}
      style={style}
      initial={{ opacity: 0, y, filter: 'blur(6px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, ease, delay }}
    >
      {children}
    </motion.div>
  );
}

export const staggerParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
};
export const staggerChild: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease } },
};

/** A number that counts up from 0 when it scrolls into view. */
export function CountUp({ value, duration = 1.2, suffix = '' }: { value: number; duration?: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, value, { duration, ease, onUpdate: (v) => setShown(Math.round(v)) });
    return () => controls.stop();
  }, [inView, value, duration]);
  return (
    <span ref={ref} aria-label={`${value}${suffix}`}>
      {shown}
      {suffix}
    </span>
  );
}

/** One row of a meter list: name, a single-hue bar against its 0-100 track, and the figure. */
export function Meter({ name, value, help, dim = false, delay = 0 }: { name: string; value: number; help?: string; dim?: boolean; delay?: number }) {
  // Watch the row, not the bar: a bar scaled to 0 has no area, so it may never count as "in view".
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-20px' });
  return (
    <div ref={ref} className={`meter ${dim ? 'dim' : ''}`} title={help ? `${name}: ${value}/100. ${help}.` : `${name}: ${value}/100`} role="listitem">
      <span className="name">{name}</span>
      <span className="track" aria-hidden="true">
        <motion.span
          className="bar"
          style={{ display: 'block', width: `${Math.max(value, 2)}%` }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: inView ? 1 : 0 }}
          transition={{ duration: 0.9, ease, delay }}
        />
      </span>
      <span className="fig">{value}</span>
    </div>
  );
}

/** Card with a soft spotlight that follows the cursor. */
export function SpotlightCard({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  return (
    <div className={`card spotlight ${className}`} style={style} onMouseMove={onMove}>
      {children}
    </div>
  );
}

/** Card that tilts slightly toward the cursor. */
export function TiltCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rx = useSpring(useTransform(y, [-0.5, 0.5], [6, -6]), { stiffness: 150, damping: 18 });
  const ry = useSpring(useTransform(x, [-0.5, 0.5], [-8, 8]), { stiffness: 150, damping: 18 });
  return (
    <motion.div
      className={className}
      style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left) / r.width - 0.5);
        y.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

/** Slow-drifting aurora blobs and a faded grid behind every page. */
export function Backdrop() {
  const drift = (dx: number, dy: number, d: number) => ({
    animate: { x: [0, dx, 0], y: [0, dy, 0] },
    transition: { duration: d, repeat: Infinity, ease: 'easeInOut' as const },
  });
  return (
    <div className="backdrop" aria-hidden="true">
      <div className="grid" />
      <motion.div className="blob a" {...drift(80, 40, 18)} />
      <motion.div className="blob b" {...drift(-60, 60, 22)} />
      <motion.div className="blob c" {...drift(-90, -50, 26)} />
    </div>
  );
}

/** Animated circular score (0-100). */
export function ScoreRing({ value, size = 168, stroke = 12, label = 'OVERALL' }: { value: number; size?: number; stroke?: number; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="score-ring" style={{ width: size, height: size }} role="img" aria-label={`${label.toLowerCase()} score ${value} out of 100`}>
      <svg viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--accent)" />
            <stop offset="1" stopColor="var(--g-analytical)" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#ring-grad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value / 100) }}
          transition={{ duration: 1.6, ease, delay: 0.2 }}
        />
      </svg>
      <div className="val">
        <b>
          <CountUp value={value} duration={1.6} />
        </b>
        <span>{label}</span>
      </div>
    </div>
  );
}
