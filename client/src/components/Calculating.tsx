import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Icon } from './Icon';
import { ease } from './ui';

const STEPS = ['Scoring your aptitude sections…', 'Reading your personality and interests…', 'Matching you against 14 careers…', 'Finding your best-fit stream…'];

export function Calculating({ error, onRetry, onHome }: { error?: string; onRetry: () => void; onHome: () => void }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (error) return;
    const t = setInterval(() => setStep((s) => (s + 1) % STEPS.length), 900);
    return () => clearInterval(t);
  }, [error]);

  if (error) {
    return (
      <div className="calc">
        <div className="alert" role="alert"><Icon name="alert" /><span>{error}</span></div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn" onClick={onHome}>Back home</button>
          <button type="button" className="btn btn-primary" onClick={onRetry}>Try again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="calc" role="status" aria-live="polite">
      <div className="orbit" aria-hidden="true">
        <div className="ring" />
        <div className="ring r2" />
        <div className="ring r3" />
        <motion.div style={{ position: 'absolute', inset: 0 }} animate={{ rotate: 360 }} transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }}>
          <span className="planet" />
        </motion.div>
        <motion.div style={{ position: 'absolute', inset: 18 }} animate={{ rotate: -360 }} transition={{ duration: 3.6, repeat: Infinity, ease: 'linear' }}>
          <span className="planet" style={{ background: 'var(--g-analytical)', boxShadow: '0 0 18px var(--g-analytical)', width: 8, height: 8, top: -4 }} />
        </motion.div>
      </div>
      <h2>Mapping your profile</h2>
      <div className="calc-steps">
        <AnimatePresence mode="wait">
          <motion.p key={step} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease }}>
            {STEPS[step]}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
